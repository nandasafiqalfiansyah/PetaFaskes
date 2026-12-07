import { PROVINCES_INDONESIA } from '../data/provinces';
import { FaskesCategory, HealthcareFacility, IslandRegion } from '../types/faskes';

export interface MapBoundsBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function inferNearestProvince(lat: number, lng: number): { provinsi: string; pulau: IslandRegion } {
  let closest = PROVINCES_INDONESIA[0];
  let bestDist = Infinity;
  for (const prov of PROVINCES_INDONESIA) {
    const d = calculateDistanceKm(lat, lng, prov.lat, prov.lng);
    if (d < bestDist) {
      bestDist = d;
      closest = prov;
    }
  }
  return { provinsi: closest.nama, pulau: closest.pulau };
}

function classifyOsmFacility(tags: Record<string, string>): {
  kategori: FaskesCategory;
  kelas: string;
} {
  const nameLower = (tags.name || '').toLowerCase();
  const amenity = (tags.amenity || '').toLowerCase();
  const healthcare = (tags.healthcare || '').toLowerCase();

  if (
    nameLower.includes('puskesmas') ||
    nameLower.includes('pustu') ||
    nameLower.includes('pusat kesehatan masyarakat')
  ) {
    return { kategori: 'puskesmas', kelas: 'Puskesmas (OSM)' };
  }

  if (
    nameLower.includes('pmi') ||
    nameLower.includes('donor darah') ||
    nameLower.includes('laboratorium') ||
    nameLower.includes('lab ') ||
    healthcare === 'laboratory' ||
    healthcare === 'blood_donation'
  ) {
    return { kategori: 'lab_pmi', kelas: 'Lab / PMI (OSM)' };
  }

  if (amenity === 'pharmacy' || healthcare === 'pharmacy' || nameLower.includes('apotek')) {
    return { kategori: 'apotek', kelas: 'Apotek (OSM)' };
  }

  if (
    amenity === 'hospital' ||
    healthcare === 'hospital' ||
    nameLower.startsWith('rs ') ||
    nameLower.startsWith('rsud') ||
    nameLower.startsWith('rsup') ||
    nameLower.startsWith('rsu ') ||
    nameLower.includes('rumah sakit')
  ) {
    return { kategori: 'rumahsakit', kelas: 'Rumah Sakit (OSM)' };
  }

  return { kategori: 'klinik', kelas: 'Klinik / Praktik (OSM)' };
}

export async function fetchOsmHealthcareInBounds(
  bounds: MapBoundsBox
): Promise<HealthcareFacility[]> {
  const bbox = `${bounds.south.toFixed(5)},${bounds.west.toFixed(5)},${bounds.north.toFixed(5)},${bounds.east.toFixed(5)}`;

  const query = `
[out:json][timeout:20];
(
  node["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](${bbox});
  way["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](${bbox});
  node["healthcare"~"^(hospital|centre|clinic|pharmacy|laboratory|blood_donation)$"](${bbox});
  way["healthcare"~"^(hospital|centre|clinic|pharmacy|laboratory|blood_donation)$"](${bbox});
);
out center 180;
`;

  let lastError: Error | null = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: `data=${encodeURIComponent(query)}`,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = (await response.json()) as { elements?: OverpassElement[] };
      const elements = json.elements ?? [];
      const results: HealthcareFacility[] = [];

      for (const el of elements) {
        const tags = el.tags;
        if (!tags || !tags.name) continue;

        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;

        const { kategori, kelas } = classifyOsmFacility(tags);
        const inferred = inferNearestProvince(lat, lng);

        const provinsi = tags['addr:province'] || tags['is_in:province'] || inferred.provinsi;
        const kabKota =
          tags['addr:city'] ||
          tags['addr:district'] ||
          tags['addr:county'] ||
          tags['addr:subdistrict'] ||
          inferred.provinsi;

        const addressParts = [
          tags['addr:street'],
          tags['addr:housenumber'],
          tags['addr:suburb'] || tags['addr:village'],
          tags['addr:city'],
        ].filter(Boolean);

        const alamat =
          tags['addr:full'] ||
          (addressParts.length > 0
            ? addressParts.join(', ')
            : `Koordinat ${lat.toFixed(4)}, ${lng.toFixed(4)} (OpenStreetMap)`);

        const openingHours = tags.opening_hours || (kategori === 'rumahsakit' ? '24 Jam' : 'Sesuai jadwal lokal');
        const igd24Jam =
          tags.emergency === 'yes' ||
          openingHours.toLowerCase().includes('24/7') ||
          kategori === 'rumahsakit';

        const layanan: string[] = [];
        if (tags['healthcare:speciality']) {
          layanan.push(
            ...tags['healthcare:speciality']
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean)
          );
        }
        if (layanan.length === 0) {
          if (kategori === 'rumahsakit') layanan.push('Layanan Rumah Sakit', 'Rawat Jalan & IGD');
          else if (kategori === 'puskesmas') layanan.push('Poli Umum', 'KIA', 'Kesehatan Masyarakat');
          else if (kategori === 'apotek') layanan.push('Kefarmasian', 'Resep Obat');
          else if (kategori === 'lab_pmi') layanan.push('Diagnostik / Donor Darah');
          else layanan.push('Poli Umum', 'Konsultasi Dokter');
        }

        results.push({
          id: `osm-${el.type}-${el.id}`,
          nama: tags.name.trim(),
          kategori,
          kelas,
          provinsi,
          kabKota,
          pulau: inferred.pulau,
          alamat,
          lat,
          lng,
          telepon: tags.phone || tags['contact:phone'],
          jamOperasional: openingHours,
          igd24Jam,
          bpjs: kategori === 'rumahsakit' || kategori === 'puskesmas',
          layanan,
          sumber: 'osm',
          osmId: `${el.type}/${el.id}`,
          website: tags.website || tags['contact:website'],
        });
      }

      return results;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Gagal terhubung ke Overpass API');
    }
  }

  throw lastError ?? new Error('Gagal memuat data OpenStreetMap.');
}

export function exportFacilitiesToGeoJSON(facilities: HealthcareFacility[]): void {
  const geojson = {
    type: 'FeatureCollection',
    name: 'petafaskes_nusantara',
    generatedAt: new Date().toISOString(),
    features: facilities.map((f) => ({
      type: 'Feature',
      properties: {
        id: f.id,
        nama: f.nama,
        kategori: f.kategori,
        kelas: f.kelas,
        provinsi: f.provinsi,
        kabKota: f.kabKota,
        pulau: f.pulau,
        alamat: f.alamat,
        telepon: f.telepon ?? '',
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

  triggerDownload(
    JSON.stringify(geojson, null, 2),
    `petafaskes-indonesia-${new Date().toISOString().slice(0, 10)}.geojson`,
    'application/geo+json;charset=utf-8'
  );
}

export function exportFacilitiesToCSV(facilities: HealthcareFacility[]): void {
  const headers = [
    'ID',
    'Nama Faskes',
    'Kategori',
    'Kelas',
    'Provinsi',
    'Kabupaten/Kota',
    'Pulau',
    'Alamat',
    'Latitude',
    'Longitude',
    'Telepon',
    'Jam Operasional',
    'IGD 24 Jam',
    'BPJS',
    'Sumber',
  ];

  const escapeCsv = (val: string | number | boolean | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = facilities.map((f) =>
    [
      f.id,
      f.nama,
      f.kategori,
      f.kelas,
      f.provinsi,
      f.kabKota,
      f.pulau,
      f.alamat,
      f.lat,
      f.lng,
      f.telepon ?? '',
      f.jamOperasional,
      f.igd24Jam ? 'Ya' : 'Tidak',
      f.bpjs ? 'Ya' : 'Tidak',
      f.sumber,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  triggerDownload(
    csvContent,
    `petafaskes-indonesia-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8'
  );
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
