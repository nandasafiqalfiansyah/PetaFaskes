import { ChevronRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { PROVINCES_INDONESIA } from '../data/provinces';
import { calculateDistanceKm } from '../services/overpass';
import {
  CATEGORY_LIST,
  CATEGORY_MAP,
  FaskesCategory,
  HealthcareFacility,
  ISLAND_REGIONS,
  IslandRegion,
} from '../types/faskes';

interface MapSidebarProps {
  facilities: HealthcareFacility[];
  totalCount: number;
  selectedId: string | null;
  onSelectFacility: (facility: HealthcareFacility) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: FaskesCategory | 'all';
  onCategoryChange: (cat: FaskesCategory | 'all') => void;
  selectedProvince: string;
  onProvinceChange: (prov: string) => void;
  selectedIsland: IslandRegion | 'all';
  onIslandChange: (island: IslandRegion | 'all') => void;
  onlyIgd: boolean;
  onToggleIgd: () => void;
  onlyBpjs: boolean;
  onToggleBpjs: () => void;
  onResetFilters: () => void;
  userLocation: { lat: number; lng: number } | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function MapSidebar({
  facilities,
  totalCount,
  selectedId,
  onSelectFacility,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedProvince,
  onProvinceChange,
  selectedIsland,
  onIslandChange,
  onlyIgd,
  onToggleIgd,
  onlyBpjs,
  onToggleBpjs,
  onResetFilters,
  userLocation,
  mobileOpen,
  onCloseMobile,
}: MapSidebarProps) {
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedProvince !== 'all' ||
    selectedIsland !== 'all' ||
    onlyIgd ||
    onlyBpjs;

  const filteredProvinces =
    selectedIsland === 'all'
      ? PROVINCES_INDONESIA
      : PROVINCES_INDONESIA.filter((p) => p.pulau === selectedIsland);

  return (
    <aside
      className={`${
        mobileOpen ? 'fixed inset-0 z-40 flex' : 'hidden lg:flex'
      } lg:static lg:z-auto w-full lg:w-[360px] h-full bg-white border-r border-slate-200 flex-col shrink-0`}
      aria-label="Filter dan daftar fasilitas kesehatan"
    >
      {/* Mobile Header */}
      <div className="flex lg:hidden items-center justify-between px-4 py-3 border-b border-slate-200">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <SlidersHorizontal className="w-4 h-4 text-teal-700" />
          <span>Cari & Filter Faskes</span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          aria-label="Tutup panel filter"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Filter Controls */}
      <div className="p-4 border-b border-slate-200 space-y-3 bg-white">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari RS, Puskesmas, kota, layanan..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua
          </button>
          {CATEGORY_LIST.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Region & Province Selects */}
        <div className="grid grid-cols-2 gap-2">
          <select
            value={selectedIsland}
            onChange={(e) => onIslandChange(e.target.value as IslandRegion | 'all')}
            aria-label="Filter wilayah kepulauan"
            className="w-full px-2.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-teal-600 cursor-pointer"
          >
            <option value="all">Semua Kepulauan</option>
            {ISLAND_REGIONS.map((island) => (
              <option key={island} value={island}>
                {island}
              </option>
            ))}
          </select>

          <select
            value={selectedProvince}
            onChange={(e) => onProvinceChange(e.target.value)}
            aria-label="Filter provinsi"
            className="w-full px-2.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-teal-600 cursor-pointer"
          >
            <option value="all">Semua Provinsi (38)</option>
            {filteredProvinces.map((prov) => (
              <option key={prov.nama} value={prov.nama}>
                {prov.nama}
              </option>
            ))}
          </select>
        </div>

        {/* Service Attribute Toggles */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleIgd}
            aria-pressed={onlyIgd}
            className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              onlyIgd
                ? 'bg-red-50 border-red-300 text-red-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            IGD 24 Jam
          </button>
          <button
            type="button"
            onClick={onToggleBpjs}
            aria-pressed={onlyBpjs}
            className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              onlyBpjs
                ? 'bg-teal-50 border-teal-300 text-teal-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Terima BPJS
          </button>
        </div>
      </div>

      {/* Results Count Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <span className="tabular-nums">
          Menampilkan <strong className="text-slate-900 font-semibold">{facilities.length}</strong>{' '}
          dari {totalCount} faskes
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-medium cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Facility List */}
      <div className="flex-1 overflow-y-auto thin-scrollbar divide-y divide-slate-100">
        {facilities.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-800">Tidak ada fasilitas yang sesuai</p>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Ubah kata kunci pencarian atau tekan tombol &ldquo;Muat Data OSM Area Ini&rdquo; di
              peta untuk mengambil data langsung dari OpenStreetMap.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          facilities.map((item) => {
            const cat = CATEGORY_MAP[item.kategori];
            const isSelected = selectedId === item.id;
            const distKm = userLocation
              ? calculateDistanceKm(userLocation.lat, userLocation.lng, item.lat, item.lng)
              : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectFacility(item);
                  onCloseMobile();
                }}
                className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                  isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">{item.nama}</div>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 mt-1">
                    <span className="font-medium" style={{ color: cat.textColor }}>
                      {cat.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.kelas}</span>
                    {item.igd24Jam && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 font-medium">IGD 24 Jam</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 truncate">
                    {item.kabKota}, {item.provinsi}
                    {distKm !== null && (
                      <span className="font-mono tabular-nums text-teal-700 font-medium">
                        {' '}
                        · {distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm.toFixed(1)} km`}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 mt-0.5 shrink-0 transition-colors ${
                    isSelected ? 'text-teal-700' : 'text-slate-300'
                  }`}
                />
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
