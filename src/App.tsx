import { SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutDataView } from './components/AboutDataView';
import { AddFacilityModal } from './components/AddFacilityModal';
import { DirectoryTableView } from './components/DirectoryTableView';
import { FacilityDetailPanel } from './components/FacilityDetailPanel';
import { MapSidebar } from './components/MapSidebar';
import { OpenMapCanvas } from './components/OpenMapCanvas';
import { ProvinceAnalyticsView } from './components/ProvinceAnalyticsView';
import { FASKES_INDONESIA } from './data/faskesIndonesia';
import {
  INDONESIA_DEFAULT_CENTER,
  INDONESIA_DEFAULT_ZOOM,
  PROVINCE_MAP,
} from './data/provinces';
import {
  calculateDistanceKm,
  fetchOsmHealthcareInBounds,
  MapBoundsBox,
} from './services/overpass';
import { FaskesCategory, HealthcareFacility, IslandRegion } from './types/faskes';

type ActiveTab = 'peta' | 'direktori' | 'sebaran' | 'tentang';

const STORAGE_KEY = 'petafaskes_community_entries_v1';

function loadCommunityEntries(): HealthcareFacility[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HealthcareFacility[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('peta');

  // Data sources: curated baseline + live OSM Overpass + local user contributions
  const [osmFacilities, setOsmFacilities] = useState<HealthcareFacility[]>([]);
  const [communityFacilities, setCommunityFacilities] = useState<HealthcareFacility[]>(() =>
    loadCommunityEntries()
  );

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FaskesCategory | 'all'>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedIsland, setSelectedIsland] = useState<IslandRegion | 'all'>('all');
  const [onlyIgd, setOnlyIgd] = useState(false);
  const [onlyBpjs, setOnlyBpjs] = useState(false);

  // Map & selection state
  const [selectedFacility, setSelectedFacility] = useState<HealthcareFacility | null>(null);
  const [flyToTarget, setFlyToTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [loadingOsm, setLoadingOsm] = useState(false);
  const [osmNotice, setOsmNotice] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Contribution modal + map pick state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [isPickingCoord, setIsPickingCoord] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Persist user-added facilities to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(communityFacilities));
    } catch {
      // Ignore storage quota errors
    }
  }, [communityFacilities]);

  // Auto-dismiss OSM feedback banner
  useEffect(() => {
    if (!osmNotice) return;
    const timer = window.setTimeout(() => setOsmNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [osmNotice]);

  // Combine all facilities cleanly
  const allFacilities = useMemo<HealthcareFacility[]>(() => {
    return [...communityFacilities, ...FASKES_INDONESIA, ...osmFacilities];
  }, [communityFacilities, osmFacilities]);

  // Apply search, category, region, province, IGD, BPJS filters & distance sorting
  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = allFacilities.filter((item) => {
      if (selectedCategory !== 'all' && item.kategori !== selectedCategory) return false;
      if (selectedIsland !== 'all' && item.pulau !== selectedIsland) return false;
      if (selectedProvince !== 'all' && item.provinsi !== selectedProvince) return false;
      if (onlyIgd && !item.igd24Jam) return false;
      if (onlyBpjs && !item.bpjs) return false;

      if (q) {
        const haystack = [
          item.nama,
          item.kabKota,
          item.provinsi,
          item.alamat,
          item.kelas,
          ...item.layanan,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (userLocation) {
      return [...list].sort((a, b) => {
        const da = calculateDistanceKm(userLocation.lat, userLocation.lng, a.lat, a.lng);
        const db = calculateDistanceKm(userLocation.lat, userLocation.lng, b.lat, b.lng);
        return da - db;
      });
    }

    return list;
  }, [
    allFacilities,
    searchQuery,
    selectedCategory,
    selectedIsland,
    selectedProvince,
    onlyIgd,
    onlyBpjs,
    userLocation,
  ]);

  const handleSelectFacility = useCallback((facility: HealthcareFacility | null) => {
    setSelectedFacility(facility);
    if (facility) {
      setFlyToTarget({
        lat: facility.lat,
        lng: facility.lng,
        zoom: 14,
        nonce: Date.now(),
      });
    }
  }, []);

  const handleProvinceChange = useCallback((prov: string) => {
    setSelectedProvince(prov);
    if (prov === 'all') {
      setFlyToTarget({
        lat: INDONESIA_DEFAULT_CENTER[0],
        lng: INDONESIA_DEFAULT_CENTER[1],
        zoom: INDONESIA_DEFAULT_ZOOM,
        nonce: Date.now(),
      });
      return;
    }

    const meta = PROVINCE_MAP[prov];
    if (meta) {
      setSelectedIsland(meta.pulau);
      setFlyToTarget({
        lat: meta.lat,
        lng: meta.lng,
        zoom: meta.zoom,
        nonce: Date.now(),
      });
    }
  }, []);

  const handleIslandChange = useCallback((island: IslandRegion | 'all') => {
    setSelectedIsland(island);
    setSelectedProvince('all');
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedProvince('all');
    setSelectedIsland('all');
    setOnlyIgd(false);
    setOnlyBpjs(false);
  }, []);

  const handleRequestUserLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setOsmNotice('Browser Anda tidak mendukung fitur geolokasi.');
      return;
    }

    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setFlyToTarget({
          lat: coords.lat,
          lng: coords.lng,
          zoom: 13,
          nonce: Date.now(),
        });
        setLocatingUser(false);
        setOsmNotice('Lokasi ditemukan. Daftar faskes diurutkan dari yang terdekat.');
      },
      () => {
        setLocatingUser(false);
        setOsmNotice('Izin lokasi ditolak atau tidak tersedia.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleFetchOsmArea = useCallback(
    async (bounds: MapBoundsBox, zoom: number) => {
      if (zoom < 10) {
        setOsmNotice(
          'Perbesar peta ke tingkat kota/kabupaten (minimal Zoom 10) sebelum memuat data OpenStreetMap.'
        );
        return;
      }

      setLoadingOsm(true);
      setOsmNotice(null);

      try {
        const fetched = await fetchOsmHealthcareInBounds(bounds);

        if (fetched.length === 0) {
          setOsmNotice('Tidak ditemukan data faskes OpenStreetMap tambahan pada area ini.');
          setLoadingOsm(false);
          return;
        }

        let addedCount = 0;
        setOsmFacilities((prev) => {
          const existingIds = new Set([
            ...prev.map((x) => x.id),
            ...FASKES_INDONESIA.map((x) => x.id),
          ]);
          const existingNames = new Set(
            [...prev, ...FASKES_INDONESIA].map((x) => x.nama.toLowerCase())
          );

          const uniqueNew = fetched.filter((item) => {
            if (existingIds.has(item.id)) return false;
            if (existingNames.has(item.nama.toLowerCase())) return false;
            return true;
          });

          addedCount = uniqueNew.length;
          return [...prev, ...uniqueNew];
        });

        setOsmNotice(
          addedCount > 0
            ? `Berhasil memuat ${addedCount} faskes baru langsung dari OpenStreetMap.`
            : 'Seluruh faskes OpenStreetMap di area ini sudah dimuat.'
        );
      } catch {
        setOsmNotice(
          'Server Overpass OpenStreetMap sedang sibuk. Coba perbesar area lebih kecil atau ulangi beberapa saat lagi.'
        );
      } finally {
        setLoadingOsm(false);
      }
    },
    []
  );

  const handleLocateFromOtherView = useCallback((facility: HealthcareFacility) => {
    setActiveTab('peta');
    setSelectedFacility(facility);
    setFlyToTarget({
      lat: facility.lat,
      lng: facility.lng,
      zoom: 14,
      nonce: Date.now(),
    });
  }, []);

  const handleSelectProvinceFromAnalytics = useCallback(
    (provinceName: string) => {
      setActiveTab('peta');
      handleProvinceChange(provinceName);
    },
    [handleProvinceChange]
  );

  const handleSaveCommunityFacility = useCallback((facility: HealthcareFacility) => {
    setCommunityFacilities((prev) => [facility, ...prev]);
    setAddModalOpen(false);
    setPickedCoords(null);
    setActiveTab('peta');
    setSelectedFacility(facility);
    setFlyToTarget({
      lat: facility.lat,
      lng: facility.lng,
      zoom: 14,
      nonce: Date.now(),
    });
    setOsmNotice(`Berhasil menambahkan "${facility.nama}" ke peta.`);
  }, []);

  const handleDeleteCommunityFacility = useCallback((id: string) => {
    setCommunityFacilities((prev) => prev.filter((item) => item.id !== id));
    setSelectedFacility((curr) => (curr?.id === id ? null : curr));
  }, []);

  const handleStartPickOnMap = useCallback(() => {
    setAddModalOpen(false);
    setActiveTab('peta');
    setIsPickingCoord(true);
  }, []);

  const handlePickCoordOnMap = useCallback((lat: number, lng: number) => {
    setPickedCoords({ lat, lng });
    setIsPickingCoord(false);
    setAddModalOpen(true);
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="h-14 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('peta')}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          PetaFaskes Nusantara
        </button>

        {/* Zone 2: 4 Concise Single-Line Text Navigation Links */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          aria-label="Navigasi utama"
        >
          {(
            [
              { id: 'peta', label: 'Peta Interaktif' },
              { id: 'direktori', label: 'Direktori Tabel' },
              { id: 'sebaran', label: 'Sebaran Provinsi' },
              { id: 'tentang', label: 'Open API' },
            ] as { id: ActiveTab; label: string }[]
          ).map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setPickedCoords(null);
              setAddModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tambah Faskes
          </button>
        </div>
      </header>

      {/* Mobile Compact Navigation Strip (only visible on < md) */}
      <nav
        className="flex md:hidden items-center justify-around bg-white border-b border-slate-200 px-2 py-1.5 text-xs font-medium shrink-0"
        aria-label="Navigasi seluler"
      >
        {(
          [
            { id: 'peta', label: 'Peta' },
            { id: 'direktori', label: 'Tabel' },
            { id: 'sebaran', label: 'Provinsi' },
            { id: 'tentang', label: 'Open API' },
          ] as { id: ActiveTab; label: string }[]
        ).map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => setActiveTab(nav.id)}
            className={`px-3 py-1 rounded-md whitespace-nowrap cursor-pointer ${
              activeTab === nav.id
                ? 'bg-teal-50 text-teal-800 font-semibold'
                : 'text-slate-600'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </nav>

      {/* Main Workspace Area */}
      <main className="flex-1 flex min-h-0 overflow-hidden relative">
        {activeTab === 'peta' && (
          <>
            <MapSidebar
              facilities={filteredFacilities}
              totalCount={allFacilities.length}
              selectedId={selectedFacility?.id ?? null}
              onSelectFacility={handleSelectFacility}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedProvince={selectedProvince}
              onProvinceChange={handleProvinceChange}
              selectedIsland={selectedIsland}
              onIslandChange={handleIslandChange}
              onlyIgd={onlyIgd}
              onToggleIgd={() => setOnlyIgd((v) => !v)}
              onlyBpjs={onlyBpjs}
              onToggleBpjs={() => setOnlyBpjs((v) => !v)}
              onResetFilters={handleResetFilters}
              userLocation={userLocation}
              mobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />

            <div className="flex-1 flex min-w-0 h-full relative">
              <OpenMapCanvas
                facilities={filteredFacilities}
                selectedFacility={selectedFacility}
                onSelectFacility={handleSelectFacility}
                flyToTarget={flyToTarget}
                userLocation={userLocation}
                onRequestUserLocation={handleRequestUserLocation}
                locatingUser={locatingUser}
                onFetchOsmArea={handleFetchOsmArea}
                loadingOsm={loadingOsm}
                osmNotice={osmNotice}
                isPickingCoord={isPickingCoord}
                onPickCoord={handlePickCoordOnMap}
                onCancelPickCoord={() => {
                  setIsPickingCoord(false);
                  setAddModalOpen(true);
                }}
              />

              {/* Mobile Floating Filter Trigger */}
              {!mobileSidebarOpen && !selectedFacility && (
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-[450] inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg shadow-lg whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter & Daftar ({filteredFacilities.length})</span>
                </button>
              )}

              {/* Selected Facility Inspector Drawer */}
              {selectedFacility && (
                <div className="fixed inset-y-0 right-0 z-[460] lg:static lg:z-20 w-full sm:w-auto">
                  <FacilityDetailPanel
                    facility={selectedFacility}
                    userLocation={userLocation}
                    onClose={() => setSelectedFacility(null)}
                    onDeleteCommunity={handleDeleteCommunityFacility}
                  />
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'direktori' && (
          <DirectoryTableView
            facilities={filteredFacilities}
            onLocateOnMap={handleLocateFromOtherView}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {activeTab === 'sebaran' && (
          <ProvinceAnalyticsView
            allFacilities={allFacilities}
            onSelectProvinceOnMap={handleSelectProvinceFromAnalytics}
          />
        )}

        {activeTab === 'tentang' && (
          <AboutDataView
            allFacilities={allFacilities}
            onGoToMap={() => setActiveTab('peta')}
          />
        )}
      </main>

      {/* Community Facility Contribution Modal */}
      <AddFacilityModal
        open={addModalOpen}
        pickedCoords={pickedCoords}
        onClose={() => {
          setAddModalOpen(false);
          setPickedCoords(null);
        }}
        onStartPickOnMap={handleStartPickOnMap}
        onSave={handleSaveCommunityFacility}
      />
    </div>
  );
}
