import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Siren,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { calculateDistanceKm } from '../services/overpass';
import { CATEGORY_MAP, HealthcareFacility } from '../types/faskes';

interface FacilityDetailPanelProps {
  facility: HealthcareFacility;
  userLocation: { lat: number; lng: number } | null;
  onClose: () => void;
  onDeleteCommunity?: (id: string) => void;
}

export function FacilityDetailPanel({
  facility,
  userLocation,
  onClose,
  onDeleteCommunity,
}: FacilityDetailPanelProps) {
  const [copied, setCopied] = useState(false);
  const category = CATEGORY_MAP[facility.kategori];

  const distanceKm = userLocation
    ? calculateDistanceKm(userLocation.lat, userLocation.lng, facility.lat, facility.lng)
    : null;

  const sourceLabel =
    facility.sumber === 'osm'
      ? 'OpenStreetMap Live'
      : facility.sumber === 'komunitas'
        ? 'Kontribusi Pengguna'
        : 'Referensi Nasional';

  const handleCopyCoords = async () => {
    const coordStr = `${facility.lat.toFixed(6)}, ${facility.lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(coordStr);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  const osmDirectionsUrl = userLocation
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLocation.lat}%2C${userLocation.lng}%3B${facility.lat}%2C${facility.lng}`
    : `https://www.openstreetmap.org/?mlat=${facility.lat}&mlon=${facility.lng}#map=16/${facility.lat}/${facility.lng}`;

  return (
    <aside
      className="w-full sm:w-[380px] h-full bg-white border-l border-slate-200 flex flex-col shrink-0 z-20"
      aria-label="Detail fasilitas kesehatan"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-semibold" style={{ color: category.textColor }}>
              {category.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{facility.kelas}</span>
          </div>
          <h2 className="text-base font-bold text-slate-900 leading-snug text-balance">
            {facility.nama}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {facility.kabKota}, {facility.provinsi}
            {distanceKm !== null && (
              <span className="font-mono tabular-nums text-teal-700 font-medium">
                {' '}
                · {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors shrink-0 cursor-pointer"
          aria-label="Tutup panel detail"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto thin-scrollbar px-5 py-4 space-y-5">
        {/* Status Availability Row (Text + Icon, never hue-only) */}
        <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-2.5">
            <Siren
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                facility.igd24Jam ? 'text-red-600' : 'text-slate-400'
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">Layanan Gawat Darurat</div>
              <div className="text-xs text-slate-600 mt-0.5">
                {facility.igd24Jam ? 'IGD / UGD 24 Jam' : 'Layanan Terjadwal'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                facility.bpjs ? 'text-teal-700' : 'text-slate-400'
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-slate-900">Jaminan Kesehatan</div>
              <div className="text-xs text-slate-600 mt-0.5">
                {facility.bpjs ? 'Menerima BPJS' : 'Umum / Swasta'}
              </div>
            </div>
          </div>
        </div>

        {/* Location & Contact Info */}
        <div className="space-y-3.5 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-medium text-slate-500">Alamat</div>
              <p className="text-slate-800 leading-relaxed mt-0.5">{facility.alamat}</p>
              <p className="text-xs text-slate-500 mt-1">
                Wilayah {facility.pulau} · {facility.provinsi}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-medium text-slate-500">Jam Operasional</div>
              <p className="text-slate-800 mt-0.5">{facility.jamOperasional}</p>
            </div>
          </div>

          {facility.telepon && (
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-medium text-slate-500">Telepon</div>
                <a
                  href={`tel:${facility.telepon.replace(/[^+\d]/g, '')}`}
                  className="text-teal-700 hover:underline font-mono tabular-nums mt-0.5 inline-block"
                >
                  {facility.telepon}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Services List */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-500 mb-2">Layanan & Poli Tersedia</h3>
          <ul className="space-y-1.5 text-sm text-slate-800">
            {facility.layanan.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Geocoordinates & Open Data Attribution */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Koordinat (WGS84)</span>
            <span className="font-mono tabular-nums text-slate-800">
              {facility.lat.toFixed(5)}, {facility.lng.toFixed(5)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Sumber Data</span>
            <span className="text-slate-700 font-medium">{sourceLabel}</span>
          </div>
          {facility.osmId && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">ID OpenStreetMap</span>
              <a
                href={`https://www.openstreetmap.org/${facility.osmId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-teal-700 hover:underline inline-flex items-center gap-1"
              >
                {facility.osmId}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2">
        <a
          href={osmDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>{userLocation ? 'Rute di OpenStreetMap' : 'Lihat di OpenStreetMap'}</span>
        </a>

        <button
          type="button"
          onClick={handleCopyCoords}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-teal-700" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>

        {facility.sumber === 'komunitas' && onDeleteCommunity && (
          <button
            type="button"
            onClick={() => onDeleteCommunity(facility.id)}
            className="p-2 text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors shrink-0 cursor-pointer"
            title="Hapus data kontribusi ini"
            aria-label="Hapus data kontribusi"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </aside>
  );
}
