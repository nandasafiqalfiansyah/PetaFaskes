import { Crosshair, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { PROVINCE_MAP, PROVINCES_INDONESIA } from '../data/provinces';
import { CATEGORY_LIST, FaskesCategory, HealthcareFacility } from '../types/faskes';

interface AddFacilityModalProps {
  open: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onStartPickOnMap: () => void;
  onSave: (facility: HealthcareFacility) => void;
}

export function AddFacilityModal({
  open,
  pickedCoords,
  onClose,
  onStartPickOnMap,
  onSave,
}: AddFacilityModalProps) {
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<FaskesCategory>('puskesmas');
  const [kelas, setKelas] = useState('Rawat Jalan');
  const [provinsi, setProvinsi] = useState('DKI Jakarta');
  const [kabKota, setKabKota] = useState('Jakarta Pusat');
  const [alamat, setAlamat] = useState('');
  const [lat, setLat] = useState('-6.1976');
  const [lng, setLng] = useState('106.8469');
  const [telepon, setTelepon] = useState('');
  const [jamOperasional, setJamOperasional] = useState('07.30–16.00 WIB');
  const [igd24Jam, setIgd24Jam] = useState(false);
  const [bpjs, setBpjs] = useState(true);
  const [layananText, setLayananText] = useState('Poli Umum, KIA, Poli Gigi');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pickedCoords) {
      setLat(pickedCoords.lat.toFixed(6));
      setLng(pickedCoords.lng.toFixed(6));
    }
  }, [pickedCoords]);

  if (!open) return null;

  const handleProvinceChange = (nextProv: string) => {
    setProvinsi(nextProv);
    const meta = PROVINCE_MAP[nextProv];
    if (meta && !pickedCoords) {
      setKabKota(meta.ibukota);
      setLat(meta.lat.toFixed(5));
      setLng(meta.lng.toFixed(5));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedLat = Number.parseFloat(lat);
    const parsedLng = Number.parseFloat(lng);

    if (!nama.trim()) {
      setError('Nama fasilitas kesehatan wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
      setError('Koordinat latitude dan longitude harus berupa angka yang valid.');
      return;
    }
    if (parsedLat < -12 || parsedLat > 7 || parsedLng < 94 || parsedLng > 142) {
      setError('Koordinat berada di luar wilayah geografis Indonesia.');
      return;
    }

    const provMeta = PROVINCE_MAP[provinsi] ?? PROVINCES_INDONESIA[0];
    const layanan = layananText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newFacility: HealthcareFacility = {
      id: `user-${Date.now()}`,
      nama: nama.trim(),
      kategori,
      kelas: kelas.trim() || 'Umum',
      provinsi,
      kabKota: kabKota.trim() || provMeta.ibukota,
      pulau: provMeta.pulau,
      alamat: alamat.trim() || `${kabKota.trim() || provMeta.ibukota}, ${provinsi}`,
      lat: parsedLat,
      lng: parsedLng,
      telepon: telepon.trim() || undefined,
      jamOperasional: jamOperasional.trim() || (igd24Jam ? '24 Jam' : 'Sesuai jadwal'),
      igd24Jam,
      bpjs,
      layanan: layanan.length > 0 ? layanan : ['Layanan Kesehatan Umum'],
      sumber: 'komunitas',
    };

    onSave(newFacility);
    // Reset form fields for next entry
    setNama('');
    setAlamat('');
    setTelepon('');
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-faskes-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="add-faskes-title" className="text-base font-bold text-slate-900">
              Tambah Titik Fasilitas Kesehatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Data tersimpan secara lokal dan dapat diekspor ke GeoJSON/CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto thin-scrollbar p-5 space-y-4">
          {error && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Fasilitas Kesehatan *
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Puskesmas Kecamatan Cilandak"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as FaskesCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kelas / Tipe
              </label>
              <input
                type="text"
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Kelas B / Rawat Inap"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Provinsi</label>
              <select
                value={provinsi}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-600"
              >
                {PROVINCES_INDONESIA.map((p) => (
                  <option key={p.nama} value={p.nama}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kabupaten / Kota
              </label>
              <input
                type="text"
                value={kabKota}
                onChange={(e) => setKabKota(e.target.value)}
                placeholder="Contoh: Kota Bandung"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          {/* Coordinates + Map Picker */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">Koordinat Lokasi (WGS84)</span>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-teal-700 bg-white hover:bg-teal-50 border border-teal-200 rounded-md transition-colors cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Pilih Titik di Peta</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Latitude</label>
                <input
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Longitude</label>
                <input
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap</label>
            <input
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Jl. Kesehatan No. 12, Kecamatan..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jam Operasional
              </label>
              <input
                type="text"
                value={jamOperasional}
                onChange={(e) => setJamOperasional(e.target.value)}
                placeholder="24 Jam / 07.30–14.30"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telepon (Opsional)
              </label>
              <input
                type="text"
                value={telepon}
                onChange={(e) => setTelepon(e.target.value)}
                placeholder="(021) 1234567"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Daftar Layanan (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={layananText}
              onChange={(e) => setLayananText(e.target.value)}
              placeholder="Poli Umum, KIA, IGD, Laboratorium"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="flex items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={igd24Jam}
                onChange={(e) => setIgd24Jam(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Tersedia IGD / UGD 24 Jam</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={bpjs}
                onChange={(e) => setBpjs(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Menerima BPJS Kesehatan</span>
            </label>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              Simpan ke Peta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
