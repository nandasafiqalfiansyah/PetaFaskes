import {
  Check,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  MapPin,
  Play,
} from 'lucide-react';
import { useState } from 'react';
import { exportFacilitiesToCSV, exportFacilitiesToGeoJSON } from '../services/overpass';
import { HealthcareFacility } from '../types/faskes';

interface AboutDataViewProps {
  allFacilities: HealthcareFacility[];
  onGoToMap: () => void;
}

interface EndpointPreset {
  id: string;
  label: string;
  path: string;
  description: string;
}

const ENDPOINT_PRESETS: EndpointPreset[] = [
  {
    id: 'faskes-all',
    label: 'Daftar Faskes (Filter & Paginasi)',
    path: '/api/v1/faskes?kategori=rumahsakit&limit=5',
    description: 'Ambil daftar rumah sakit atau puskesmas dengan filter provinsi, pulau, IGD, dan BPJS.',
  },
  {
    id: 'faskes-geojson',
    label: 'Format GeoJSON (GIS / Leaflet)',
    path: '/api/v1/faskes?kategori=puskesmas&format=geojson',
    description: 'Langsung siap dipakai di Leaflet, MapLibre, QGIS, atau Google Earth sebagai FeatureCollection.',
  },
  {
    id: 'faskes-nearby',
    label: 'Cari Faskes Terdekat (Radius KM)',
    path: '/api/v1/faskes/nearby?lat=-6.2088&lng=106.8456&radius_km=20&limit=5',
    description: 'Menghitung jarak Haversine dalam kilometer dari titik koordinat pengguna.',
  },
  {
    id: 'provinsi',
    label: 'Daftar 38 Provinsi Indonesia',
    path: '/api/v1/provinsi',
    description: 'Seluruh 38 provinsi beserta ibu kota, koordinat tengah, dan agregasi jumlah faskes.',
  },
  {
    id: 'stats',
    label: 'Statistik Nasional',
    path: '/api/v1/stats',
    description: 'Ringkasan total faskes berdasarkan kategori, pulau, IGD 24 Jam, dan BPJS.',
  },
  {
    id: 'detail',
    label: 'Detail Satu Faskes (ID)',
    path: '/api/v1/faskes/rs-dki-rscm',
    description: 'Mengambil informasi lengkap satu titik fasilitas kesehatan berdasarkan ID unik.',
  },
  {
    id: 'osm-area',
    label: 'Proxy Live OpenStreetMap (Area)',
    path: '/api/v1/osm/area?south=-6.21&west=106.82&north=-6.18&east=106.86',
    description: 'Tarik titik fasilitas kesehatan terbaru langsung dari OpenStreetMap Overpass API.',
  },
  {
    id: 'openapi',
    label: 'Spesifikasi OpenAPI 3.1.0',
    path: '/api/openapi.json',
    description: 'Skema OpenAPI 3.1 JSON standar untuk impor ke Postman, Insomnia, atau Swagger.',
  },
];

export function AboutDataView({ allFacilities, onGoToMap }: AboutDataViewProps) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointPreset>(ENDPOINT_PRESETS[0]);
  const [customPath, setCustomPath] = useState<string>(ENDPOINT_PRESETS[0].path);
  const [loading, setLoading] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState<string>(
    'Klik "Kirim Permintaan" untuk melihat respons JSON/GeoJSON langsung dari server Open API.'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSelectPreset = (preset: EndpointPreset) => {
    setSelectedEndpoint(preset);
    setCustomPath(preset.path);
  };

  const handleRunRequest = async (targetPath: string) => {
    const cleanPath = targetPath.startsWith('/api/') ? targetPath : '/api/v1/health';
    setLoading(true);
    setResponseStatus(null);
    try {
      const res = await fetch(cleanPath, { headers: { Accept: 'application/json' } });
      setResponseStatus(res.status);
      const text = await res.text();
      try {
        const parsed = JSON.parse(text);
        setResponseBody(JSON.stringify(parsed, null, 2));
      } catch {
        setResponseBody(text);
      }
    } catch {
      setResponseStatus(0);
      setResponseBody('Gagal menghubungi endpoint API. Pastikan server sedang berjalan.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const curlSnippet = `curl -s "${origin}${customPath}"`;
  const jsSnippet = `const res = await fetch("${origin}${customPath}");\nconst data = await res.json();\nconsole.log(data);`;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
              Free Open API & Data Terbuka Faskes Indonesia
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
              Seluruh endpoint bersifat publik, gratis, tanpa API key, mendukung CORS lintas domain,
              serta dilengkapi spesifikasi standar OpenAPI 3.1.0 dalam format JSON dan GeoJSON.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/api/openapi.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>openapi.json</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <a
              href="/api/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Dokumen Standalone</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Interactive Open API Playground */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Endpoint List */}
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100">
              <div className="px-4 py-3 bg-slate-50 text-xs font-semibold text-slate-600">
                Endpoint Publik Gratis (GET · Tanpa API Key)
              </div>
              {ENDPOINT_PRESETS.map((ep) => {
                const active = selectedEndpoint.id === ep.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => handleSelectPreset(ep)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      active ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-teal-700">GET</span>
                      <span className="font-mono text-slate-800 truncate">{ep.path.split('?')[0]}</span>
                    </div>
                    <div className="text-xs font-medium text-slate-900 mt-1">{ep.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {ep.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Tester & Code Snippets */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="p-4 border-b border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-teal-700 shrink-0">GET</span>
                  <input
                    type="text"
                    value={customPath}
                    onChange={(e) => setCustomPath(e.target.value)}
                    aria-label="Path endpoint Open API"
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleRunRequest(customPath)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Kirim Permintaan</span>
                  </button>
                </div>

                {/* Ready-to-copy cURL & Fetch */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="bg-slate-900 text-slate-200 rounded-lg p-2.5 flex items-start justify-between gap-2">
                    <code className="font-mono break-all leading-relaxed">{curlSnippet}</code>
                    <button
                      type="button"
                      onClick={() => handleCopy('curl', curlSnippet)}
                      className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                      title="Salin perintah cURL"
                      aria-label="Salin perintah cURL"
                    >
                      {copiedId === 'curl' ? (
                        <Check className="w-3.5 h-3.5 text-teal-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="bg-slate-900 text-slate-200 rounded-lg p-2.5 flex items-start justify-between gap-2">
                    <code className="font-mono whitespace-pre-wrap break-all leading-relaxed">
                      {jsSnippet}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy('js', jsSnippet)}
                      className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                      title="Salin kode JavaScript fetch"
                      aria-label="Salin kode JavaScript fetch"
                    >
                      {copiedId === 'js' ? (
                        <Check className="w-3.5 h-3.5 text-teal-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Response Viewer */}
              <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 min-h-[280px] max-h-[420px]">
                <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>Respons Langsung</span>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    {responseStatus !== null && (
                      <span
                        className={
                          responseStatus >= 200 && responseStatus < 300
                            ? 'text-teal-400'
                            : 'text-red-400'
                        }
                      >
                        HTTP {responseStatus}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy('resp', responseBody)}
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                    >
                      {copiedId === 'resp' ? (
                        <Check className="w-3 h-3 text-teal-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === 'resp' ? 'Tersalin' : 'Salin JSON'}</span>
                    </button>
                  </div>
                </div>
                <pre className="flex-1 overflow-auto thin-scrollbar p-4 text-xs font-mono leading-relaxed text-slate-200">
                  {responseBody}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Architecture Principles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Globe className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900">Peta Dasar Terbuka (ODbL)</h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Menggunakan Leaflet dengan pilihan peta Carto Voyager, OpenStreetMap Standard, Citra
              Satelit Esri, dan OpenTopoMap tanpa kunci API berbayar.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Database className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900">Integrasi Overpass API Live</h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Tersedia langsung melalui tombol peta maupun endpoint server{' '}
              <code className="font-mono text-slate-800">/api/v1/osm/area</code> yang dibatasi aman
              di wilayah geografis Indonesia.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Layers className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900">Format Terbuka GeoJSON & CSV</h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Semua titik referensi, hasil Overpass OSM, dan kontribusi lokal dapat diunduh dalam
              format GIS GeoJSON (WGS84) atau tabel CSV.
            </p>
          </div>
        </div>

        {/* Bottom Export & Back Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportFacilitiesToGeoJSON(allFacilities)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh GeoJSON ({allFacilities.length})</span>
            </button>
            <button
              type="button"
              onClick={() => exportFacilitiesToCSV(allFacilities)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh CSV</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onGoToMap}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Kembali ke Peta Interaktif</span>
          </button>
        </div>
      </div>
    </div>
  );
}
