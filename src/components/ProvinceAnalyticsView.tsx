import { ArrowUpRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PROVINCES_INDONESIA } from '../data/provinces';
import { HealthcareFacility, ISLAND_REGIONS, IslandRegion } from '../types/faskes';

interface ProvinceAnalyticsViewProps {
  allFacilities: HealthcareFacility[];
  onSelectProvinceOnMap: (provinceName: string) => void;
}

export function ProvinceAnalyticsView({
  allFacilities,
  onSelectProvinceOnMap,
}: ProvinceAnalyticsViewProps) {
  const [regionFilter, setRegionFilter] = useState<IslandRegion | 'all'>('all');

  const stats = useMemo(() => {
    const total = allFacilities.length;
    const rs = allFacilities.filter((f) => f.kategori === 'rumahsakit').length;
    const pkm = allFacilities.filter((f) => f.kategori === 'puskesmas').length;
    const lainnya = total - rs - pkm;
    const igdCount = allFacilities.filter((f) => f.igd24Jam).length;
    const coveredProvinces = new Set(allFacilities.map((f) => f.provinsi)).size;
    return { total, rs, pkm, lainnya, igdCount, coveredProvinces };
  }, [allFacilities]);

  const provinceRows = useMemo(() => {
    const provinces =
      regionFilter === 'all'
        ? PROVINCES_INDONESIA
        : PROVINCES_INDONESIA.filter((p) => p.pulau === regionFilter);

    return provinces
      .map((prov) => {
        const list = allFacilities.filter((f) => f.provinsi === prov.nama);
        const rs = list.filter((f) => f.kategori === 'rumahsakit').length;
        const puskesmas = list.filter((f) => f.kategori === 'puskesmas').length;
        const klinikApotekLab = list.length - rs - puskesmas;
        const igd = list.filter((f) => f.igd24Jam).length;
        return {
          ...prov,
          total: list.length,
          rs,
          puskesmas,
          klinikApotekLab,
          igd,
        };
      })
      .sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama, 'id'));
  }, [allFacilities, regionFilter]);

  const maxProvinceTotal = Math.max(1, ...provinceRows.map((r) => r.total));

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Sebaran Fasilitas Kesehatan per Provinsi
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ringkasan cakupan fasilitas kesehatan pada 38 provinsi Indonesia. Klik provinsi untuk
            langsung meninjau titiknya di peta terbuka.
          </p>
        </div>

        {/* 4-Column Flat Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500">Total Titik Terpetakan</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {stats.total}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Termasuk data OSM & kontribusi
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500">Rumah Sakit Rujukan</div>
            <div className="text-2xl font-bold text-red-700 font-mono tabular-nums mt-1.5">
              {stats.rs}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {stats.igdCount} faskes berstatus IGD 24 Jam
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500">Puskesmas</div>
            <div className="text-2xl font-bold text-teal-700 font-mono tabular-nums mt-1.5">
              {stats.pkm}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              +{stats.lainnya} klinik, apotek & PMI
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500">Cakupan Provinsi</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1.5">
              {stats.coveredProvinces} / 38
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Dari Aceh hingga Papua Selatan
            </div>
          </div>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setRegionFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              regionFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Wilayah (38)
          </button>
          {ISLAND_REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                regionFilter === region
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {region}
            </button>
          ))}
        </div>

        {/* Province Breakdown Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Provinsi</th>
                  <th className="py-3 px-4">Kepulauan</th>
                  <th className="py-3 px-4 text-right">Rumah Sakit</th>
                  <th className="py-3 px-4 text-right">Puskesmas</th>
                  <th className="py-3 px-4 text-right">Klinik / Apotek / Lab</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 w-48">Proporsi</th>
                  <th className="py-3 px-4 text-right">Buka Peta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {provinceRows.map((row) => {
                  const pct = Math.round((row.total / maxProvinceTotal) * 100);
                  return (
                    <tr
                      key={row.nama}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{row.nama}</div>
                        <div className="text-xs text-slate-500">Ibu kota: {row.ibukota}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{row.pulau}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700 font-medium">
                        {row.rs}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-teal-700 font-medium">
                        {row.puskesmas}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.klinikApotekLab}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {row.total}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-600 rounded-full"
                            style={{ width: `${Math.max(pct, row.total > 0 ? 6 : 0)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectProvinceOnMap(row.nama)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                        >
                          <span>Lihat</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
