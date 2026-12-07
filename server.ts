import express from 'express';
import path from 'path';
import { FASKES_INDONESIA } from './src/data/faskesIndonesia.ts';
import { PROVINCES_INDONESIA } from './src/data/provinces.ts';
import { buildOpenApiSpec } from './src/server/openapi.ts';
import type { FaskesCategory, HealthcareFacility, IslandRegion } from './src/types/faskes.ts';

const VALID_CATEGORIES = new Set<string>([
  'rumahsakit',
  'puskesmas',
  'klinik',
  'apotek',
  'lab_pmi',
]);

const VALID_ISLANDS = new Set<string>([
  'Sumatera',
  'Jawa',
  'Bali & Nusa Tenggara',
  'Kalimantan',
  'Sulawesi',
  'Maluku',
  'Papua',
]);

const OVERPASS_ALLOWLIST = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

// Simple in-memory rate limiter for Overpass proxy (20 req/min per IP)
const osmRateMap = new Map<string, { count: number; resetAt: number }>();

function checkOsmRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = osmRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    osmRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 20) {
    return false;
  }
  entry.count += 1;
  return true;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toGeoJson(facilities: HealthcareFacility[]) {
  return {
    type: 'FeatureCollection',
    name: 'petafaskes_nusantara',
    generatedAt: new Date().toISOString(),
    features: facilities.map((f) => ({
      type: 'Feature',
      id: f.id,
      properties: {
        id: f.id,
        nama: f.nama,
        kategori: f.kategori,
        kelas: f.kelas,
        provinsi: f.provinsi,
        kabKota: f.kabKota,
        pulau: f.pulau,
        alamat: f.alamat,
        telepon: f.telepon ?? null,
        jamOperasional: f.jamOperasional,
        igd24Jam: f.igd24Jam,
        bpjs: f.bpjs,
        layanan: f.layanan,
        sumber: f.sumber,
      },
      geometry: {
        type: 'Point',
        coordinates: [f.lng, f.lat],
      },
    })),
  };
}

function inferNearestProvince(lat: number, lng: number): { provinsi: string; pulau: IslandRegion } {
  let closest = PROVINCES_INDONESIA[0];
  let best = Infinity;
  for (const p of PROVINCES_INDONESIA) {
    const d = haversineKm(lat, lng, p.lat, p.lng);
    if (d < best) {
      best = d;
      closest = p;
    }
  }
  return { provinsi: closest.nama, pulau: closest.pulau };
}

function classifyOsmTags(tags: Record<string, string>): {
  kategori: FaskesCategory;
  kelas: string;
} {
  const name = (tags.name || '').toLowerCase();
  const amenity = (tags.amenity || '').toLowerCase();
  const healthcare = (tags.healthcare || '').toLowerCase();

  if (name.includes('puskesmas') || name.includes('pustu')) {
    return { kategori: 'puskesmas', kelas: 'Puskesmas (OSM)' };
  }
  if (
    name.includes('pmi') ||
    name.includes('donor darah') ||
    name.includes('laboratorium') ||
    healthcare === 'laboratory' ||
    healthcare === 'blood_donation'
  ) {
    return { kategori: 'lab_pmi', kelas: 'Lab / PMI (OSM)' };
  }
  if (amenity === 'pharmacy' || healthcare === 'pharmacy' || name.includes('apotek')) {
    return { kategori: 'apotek', kelas: 'Apotek (OSM)' };
  }
  if (
    amenity === 'hospital' ||
    healthcare === 'hospital' ||
    name.startsWith('rs ') ||
    name.startsWith('rsud') ||
    name.startsWith('rsup') ||
    name.includes('rumah sakit')
  ) {
    return { kategori: 'rumahsakit', kelas: 'Rumah Sakit (OSM)' };
  }
  return { kategori: 'klinik', kelas: 'Klinik (OSM)' };
}

function createApiRouter(): express.Router {
  const router = express.Router();

  // Public read-only Open Data CORS headers (GET/HEAD/OPTIONS only, no credentials/auth)
  router.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // OpenAPI 3.1.0 JSON Spec
  router.get('/openapi.json', (req, res) => {
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'https' ? 'https' : 'http';
    const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000')
      .split(',')[0]
      .trim();
    const host = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
    const baseUrl = `${proto}://${host}`;
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(buildOpenApiSpec(baseUrl));
  });

  // Standalone Free OpenAPI Documentation HTML
  router.get('/docs', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Dokumentasi Open API — PetaFaskes Nusantara</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; line-height: 1.6; }
      header { background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 16px 24px; display: flex; justify-content: space-between; align-items: center; }
      main { max-width: 960px; margin: 0 auto; padding: 32px 24px; }
      .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; }
      code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 13px; background: #f1f5f9; padding: 2px 6px; border-radius: 4px; }
      pre { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; background: #0f172a; color: #e2e8f0; padding: 14px; border-radius: 8px; overflow-x: auto; }
      .method { display: inline-block; font-size: 12px; font-weight: 700; color: #0f766e; margin-right: 8px; }
      a { color: #0f766e; text-decoration: none; font-weight: 600; }
      a:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <header>
      <strong>PetaFaskes Nusantara — Open API v1</strong>
      <div>
        <a href="/api/openapi.json">Unduh openapi.json</a>
        &nbsp;·&nbsp;
        <a href="/">Buka Peta Interaktif</a>
      </div>
    </header>
    <main>
      <h1>Dokumentasi Free Open API</h1>
      <p>API publik gratis tanpa API key untuk mengakses data fasilitas kesehatan (Rumah Sakit, Puskesmas, Klinik, Apotek, PMI/Lab) di 38 provinsi Indonesia.</p>
      <div id="endpoints">Memuat spesifikasi OpenAPI...</div>
    </main>
    <script>
      fetch('/api/openapi.json')
        .then((r) => r.json())
        .then((spec) => {
          const root = document.getElementById('endpoints');
          root.innerHTML = '';
          Object.entries(spec.paths || {}).forEach(([route, methods]) => {
            const getOp = methods.get;
            if (!getOp) return;
            const card = document.createElement('div');
            card.className = 'card';
            const title = document.createElement('div');
            const m = document.createElement('span');
            m.className = 'method';
            m.textContent = 'GET';
            const code = document.createElement('code');
            code.textContent = route;
            title.appendChild(m);
            title.appendChild(code);
            const h3 = document.createElement('h3');
            h3.style.margin = '8px 0 4px';
            h3.textContent = getOp.summary || '';
            const p = document.createElement('p');
            p.style.margin = '0 0 10px';
            p.style.color = '#475569';
            p.style.fontSize = '14px';
            p.textContent = getOp.description || '';
            card.appendChild(title);
            card.appendChild(h3);
            card.appendChild(p);
            if (!route.includes('{')) {
              const link = document.createElement('a');
              link.href = route.includes('nearby')
                ? route + '?lat=-6.2088&lng=106.8456&radius_km=25'
                : route.includes('osm/area')
                  ? route + '?south=-6.23&west=106.80&north=-6.17&east=106.87'
                  : route;
              link.target = '_blank';
              link.textContent = 'Buka Contoh Respons →';
              card.appendChild(link);
            }
            root.appendChild(card);
          });
        })
        .catch(() => {
          document.getElementById('endpoints').textContent = 'Gagal memuat /api/openapi.json';
        });
    </script>
  </body>
</html>`);
  });

  // GET /api/v1/health
  router.get('/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'PetaFaskes Nusantara Open API',
      version: '1.0.0',
      authRequired: false,
      license: 'ODbL 1.0 / Open Data',
      totalFacilities: FASKES_INDONESIA.length,
      totalProvinces: PROVINCES_INDONESIA.length,
      openapi: '/api/openapi.json',
      docs: '/api/docs',
    });
  });

  // GET /api/v1/faskes
  router.get('/v1/faskes', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100).toLowerCase() : '';
    const kategori = typeof req.query.kategori === 'string' ? req.query.kategori.trim().toLowerCase() : '';
    const provinsi = typeof req.query.provinsi === 'string' ? req.query.provinsi.trim().toLowerCase() : '';
    const pulau = typeof req.query.pulau === 'string' ? req.query.pulau.trim() : '';
    const igdParam = typeof req.query.igd === 'string' ? req.query.igd.trim().toLowerCase() : '';
    const bpjsParam = typeof req.query.bpjs === 'string' ? req.query.bpjs.trim().toLowerCase() : '';
    const format = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';

    if (kategori && !VALID_CATEGORIES.has(kategori)) {
      res.status(400).json({
        error: 'Parameter kategori tidak valid.',
        allowed: Array.from(VALID_CATEGORIES),
      });
      return;
    }

    if (pulau && !VALID_ISLANDS.has(pulau)) {
      res.status(400).json({
        error: 'Parameter pulau tidak valid.',
        allowed: Array.from(VALID_ISLANDS),
      });
      return;
    }

    const filtered = FASKES_INDONESIA.filter((item) => {
      if (kategori && item.kategori !== kategori) return false;
      if (pulau && item.pulau !== pulau) return false;
      if (provinsi && item.provinsi.toLowerCase() !== provinsi) return false;
      if (igdParam === 'true' && !item.igd24Jam) return false;
      if (igdParam === 'false' && item.igd24Jam) return false;
      if (bpjsParam === 'true' && !item.bpjs) return false;
      if (bpjsParam === 'false' && item.bpjs) return false;

      if (q) {
        const hay = [
          item.nama,
          item.kabKota,
          item.provinsi,
          item.alamat,
          item.kelas,
          ...item.layanan,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (format === 'geojson') {
      res.setHeader('Content-Type', 'application/geo+json; charset=utf-8');
      res.json(toGeoJson(filtered));
      return;
    }

    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);
    const limit = Math.min(200, Math.max(1, Number.parseInt(String(req.query.limit ?? '50'), 10) || 50));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const data = filtered.slice(offset, offset + limit);

    res.json({
      meta: {
        total,
        page,
        limit,
        totalPages,
        filters: {
          q: q || null,
          kategori: kategori || null,
          provinsi: provinsi || null,
          pulau: pulau || null,
        },
      },
      data,
    });
  });

  // GET /api/v1/faskes/nearby
  router.get('/v1/faskes/nearby', (req, res) => {
    const lat = Number.parseFloat(String(req.query.lat ?? ''));
    const lng = Number.parseFloat(String(req.query.lng ?? ''));
    const radiusKm = Math.min(
      500,
      Math.max(0.5, Number.parseFloat(String(req.query.radius_km ?? '50')) || 50)
    );
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit ?? '20'), 10) || 20));
    const kategori = typeof req.query.kategori === 'string' ? req.query.kategori.trim().toLowerCase() : '';

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -12 || lat > 7 || lng < 94 || lng > 142) {
      res.status(400).json({
        error: 'Parameter lat (-12..7) dan lng (94..142) wajib valid dalam wilayah Indonesia.',
      });
      return;
    }

    if (kategori && !VALID_CATEGORIES.has(kategori)) {
      res.status(400).json({
        error: 'Parameter kategori tidak valid.',
        allowed: Array.from(VALID_CATEGORIES),
      });
      return;
    }

    const results = FASKES_INDONESIA.filter((item) => !kategori || item.kategori === kategori)
      .map((item) => ({
        ...item,
        jarakKm: Number(haversineKm(lat, lng, item.lat, item.lng).toFixed(2)),
      }))
      .filter((item) => item.jarakKm <= radiusKm)
      .sort((a, b) => a.jarakKm - b.jarakKm)
      .slice(0, limit);

    res.json({
      meta: {
        origin: { lat, lng },
        radiusKm,
        total: results.length,
      },
      data: results,
    });
  });

  // GET /api/v1/faskes/:id
  router.get('/v1/faskes/:id', (req, res) => {
    const id = req.params.id.trim().slice(0, 80);
    const found = FASKES_INDONESIA.find((item) => item.id === id);
    if (!found) {
      res.status(404).json({ error: 'Fasilitas kesehatan tidak ditemukan.', id });
      return;
    }
    res.json({ data: found });
  });

  // GET /api/v1/provinsi
  router.get('/v1/provinsi', (req, res) => {
    const pulau = typeof req.query.pulau === 'string' ? req.query.pulau.trim() : '';
    if (pulau && !VALID_ISLANDS.has(pulau)) {
      res.status(400).json({
        error: 'Parameter pulau tidak valid.',
        allowed: Array.from(VALID_ISLANDS),
      });
      return;
    }

    const list = PROVINCES_INDONESIA.filter((p) => !pulau || p.pulau === pulau).map((prov) => {
      const items = FASKES_INDONESIA.filter((f) => f.provinsi === prov.nama);
      return {
        ...prov,
        totalFaskes: items.length,
        rumahSakit: items.filter((f) => f.kategori === 'rumahsakit').length,
        puskesmas: items.filter((f) => f.kategori === 'puskesmas').length,
        lainnya: items.filter((f) => f.kategori !== 'rumahsakit' && f.kategori !== 'puskesmas').length,
      };
    });

    res.json({
      meta: { total: list.length },
      data: list,
    });
  });

  // GET /api/v1/stats
  router.get('/v1/stats', (_req, res) => {
    const byKategori: Record<string, number> = {
      rumahsakit: 0,
      puskesmas: 0,
      klinik: 0,
      apotek: 0,
      lab_pmi: 0,
    };
    const byPulau: Record<string, number> = {};

    let igd24Jam = 0;
    let bpjs = 0;

    for (const f of FASKES_INDONESIA) {
      byKategori[f.kategori] = (byKategori[f.kategori] ?? 0) + 1;
      byPulau[f.pulau] = (byPulau[f.pulau] ?? 0) + 1;
      if (f.igd24Jam) igd24Jam += 1;
      if (f.bpjs) bpjs += 1;
    }

    res.json({
      totalFacilities: FASKES_INDONESIA.length,
      totalProvinces: PROVINCES_INDONESIA.length,
      coveredProvinces: new Set(FASKES_INDONESIA.map((f) => f.provinsi)).size,
      igd24Jam,
      bpjs,
      byKategori,
      byPulau,
    });
  });

  // GET /api/v1/osm/area — Safe Overpass API proxy constrained strictly to Indonesian bbox
  router.get('/v1/osm/area', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkOsmRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Terlalu banyak permintaan Overpass API. Coba lagi dalam 1 menit.',
      });
      return;
    }

    const south = Number.parseFloat(String(req.query.south ?? ''));
    const west = Number.parseFloat(String(req.query.west ?? ''));
    const north = Number.parseFloat(String(req.query.north ?? ''));
    const east = Number.parseFloat(String(req.query.east ?? ''));
    const format = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';

    if (
      !Number.isFinite(south) ||
      !Number.isFinite(west) ||
      !Number.isFinite(north) ||
      !Number.isFinite(east) ||
      south >= north ||
      west >= east
    ) {
      res.status(400).json({
        error: 'Parameter south, west, north, dan east harus berupa bounding box valid.',
      });
      return;
    }

    if (south < -12 || north > 7 || west < 94 || east > 142) {
      res.status(400).json({
        error: 'Bounding box harus berada di dalam wilayah geografis Indonesia.',
      });
      return;
    }

    if (north - south > 1.2 || east - west > 1.2) {
      res.status(400).json({
        error: 'Area bounding box terlalu luas (maksimal rentang 1.2 derajat per kueri).',
      });
      return;
    }

    const bbox = `${south.toFixed(5)},${west.toFixed(5)},${north.toFixed(5)},${east.toFixed(5)}`;
    const query = `
[out:json][timeout:15];
(
  node["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](${bbox});
  way["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](${bbox});
  node["healthcare"~"^(hospital|centre|clinic|pharmacy|laboratory|blood_donation)$"](${bbox});
  way["healthcare"~"^(hospital|centre|clinic|pharmacy|laboratory|blood_donation)$"](${bbox});
);
out center 150;
`;

    for (const endpoint of OVERPASS_ALLOWLIST) {
      try {
        const upstream = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(15_000),
        });

        if (!upstream.ok) continue;

        const payload = (await upstream.json()) as {
          elements?: Array<{
            type: 'node' | 'way' | 'relation';
            id: number;
            lat?: number;
            lon?: number;
            center?: { lat: number; lon: number };
            tags?: Record<string, string>;
          }>;
        };

        const facilities: HealthcareFacility[] = [];
        for (const el of payload.elements ?? []) {
          const tags = el.tags;
          if (!tags?.name) continue;
          const lat = el.lat ?? el.center?.lat;
          const lng = el.lon ?? el.center?.lon;
          if (typeof lat !== 'number' || typeof lng !== 'number') continue;

          const { kategori, kelas } = classifyOsmTags(tags);
          const nearest = inferNearestProvince(lat, lng);

          facilities.push({
            id: `osm-${el.type}-${el.id}`,
            nama: tags.name.trim(),
            kategori,
            kelas,
            provinsi: tags['addr:province'] || nearest.provinsi,
            kabKota: tags['addr:city'] || tags['addr:district'] || nearest.provinsi,
            pulau: nearest.pulau,
            alamat:
              tags['addr:full'] ||
              [tags['addr:street'], tags['addr:suburb'], tags['addr:city']]
                .filter(Boolean)
                .join(', ') ||
              `Koordinat ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            lat,
            lng,
            telepon: tags.phone || tags['contact:phone'],
            jamOperasional: tags.opening_hours || (kategori === 'rumahsakit' ? '24 Jam' : 'Sesuai jadwal'),
            igd24Jam: tags.emergency === 'yes' || kategori === 'rumahsakit',
            bpjs: kategori === 'rumahsakit' || kategori === 'puskesmas',
            layanan: ['Data Terbuka OpenStreetMap'],
            sumber: 'osm',
            osmId: `${el.type}/${el.id}`,
          });
        }

        if (format === 'geojson') {
          res.setHeader('Content-Type', 'application/geo+json; charset=utf-8');
          res.json(toGeoJson(facilities));
          return;
        }

        res.json({
          meta: {
            source: 'OpenStreetMap Overpass API',
            bbox: { south, west, north, east },
            total: facilities.length,
          },
          data: facilities,
        });
        return;
      } catch {
        // Try next mirror in allowlist
      }
    }

    res.status(502).json({
      error: 'Server Overpass OpenStreetMap sedang tidak merespons. Silakan coba kembali.',
    });
  });

  // Catch unknown /api/* routes with JSON 404
  router.use((_req, res) => {
    res.status(404).json({
      error: 'Endpoint API tidak ditemukan. Lihat /api/openapi.json atau /api/docs.',
    });
  });

  return router;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const PORT = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;

  // Mount Open API routes
  app.use('/api', createApiRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PetaFaskes Nusantara server berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal memulai server:', err);
  process.exit(1);
});
