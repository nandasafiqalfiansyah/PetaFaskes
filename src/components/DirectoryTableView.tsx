import { ArrowUpDown, Download, MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportFacilitiesToCSV, exportFacilitiesToGeoJSON } from '../services/overpass';
import { CATEGORY_MAP, HealthcareFacility } from '../types/faskes';

interface DirectoryTableViewProps {
  facilities: HealthcareFacility[];
  onLocateOnMap: (facility: HealthcareFacility) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type SortField = 'nama' | 'kategori' | 'provinsi' | 'kabKota';

export function DirectoryTableView({
  facilities,
  onLocateOnMap,
  searchQuery,
  onSearchChange,
}: DirectoryTableViewProps) {
  const [sortField, setSortField] = useState<SortField>('provinsi');
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    const copy = [...facilities];
    copy.sort((a, b) => {
      const av = a[sortField].toLowerCase();
      const bv = b[sortField].toLowerCase();
      return sortAsc ? av.localeCompare(bv, 'id') : bv.localeCompare(av, 'id');
    });
    return copy;
  }, [facilities, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Direktori Fasilitas Kesehatan Nasional
            </h1>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              {sorted.length} titik fasilitas kesehatan terfilter. Klik baris mana saja untuk menuju
              lokasinya di peta terbuka.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportFacilitiesToGeoJSON(sorted)}
              disabled={sorted.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor GeoJSON</span>
            </button>
            <button
              type="button"
              onClick={() => exportFacilitiesToCSV(sorted)}
              disabled={sorted.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        {/* Inline Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Saring tabel berdasarkan nama, kota, atau provinsi..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
          />
        </div>

        {/* High-Density Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('nama')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Nama Fasilitas</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('kategori')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Kategori & Kelas</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('provinsi')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Provinsi</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('kabKota')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Kabupaten / Kota</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Layanan</th>
                  <th className="py-3 px-4 text-right">Koordinat</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sorted.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 text-sm">
                      Tidak ada data fasilitas kesehatan yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  sorted.map((item) => {
                    const cat = CATEGORY_MAP[item.kategori];
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">{item.nama}</div>
                          <div className="text-xs text-slate-500 truncate max-w-xs">
                            {item.alamat}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="text-xs font-semibold" style={{ color: cat.textColor }}>
                            {cat.label}
                          </span>
                          <span className="text-xs text-slate-400 mx-1">·</span>
                          <span className="text-xs text-slate-600">{item.kelas}</span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          {item.provinsi}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {item.kabKota}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {item.igd24Jam ? 'IGD 24 Jam' : 'Reguler'}
                          {' · '}
                          {item.bpjs ? 'BPJS' : 'Umum'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onLocateOnMap(item)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Peta</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
