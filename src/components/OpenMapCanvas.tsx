import L from 'leaflet';
import {
  Compass,
  Crosshair,
  DownloadCloud,
  Layers,
  Loader2,
  LocateFixed,
  Minus,
  Plus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { INDONESIA_DEFAULT_CENTER, INDONESIA_DEFAULT_ZOOM } from '../data/provinces';
import { MapBoundsBox } from '../services/overpass';
import {
  BasemapId,
  CATEGORY_LIST,
  CATEGORY_MAP,
  FaskesCategory,
  HealthcareFacility,
} from '../types/faskes';

interface OpenMapCanvasProps {
  facilities: HealthcareFacility[];
  selectedFacility: HealthcareFacility | null;
  onSelectFacility: (facility: HealthcareFacility | null) => void;
  flyToTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
  userLocation: { lat: number; lng: number } | null;
  onRequestUserLocation: () => void;
  locatingUser: boolean;
  onFetchOsmArea: (bounds: MapBoundsBox, zoom: number) => void;
  loadingOsm: boolean;
  osmNotice: string | null;
  isPickingCoord: boolean;
  onPickCoord: (lat: number, lng: number) => void;
  onCancelPickCoord: () => void;
}

const BASEMAPS: Record<
  BasemapId,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  carto_light: {
    label: 'Peta',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: 19,
  },
  osm_standard: {
    label: 'OSM',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satelit',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
  topo: {
    label: 'Topografi',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors, SRTM | &copy; OpenTopoMap',
    maxZoom: 17,
  },
};

function getCategorySvgGlyph(category: FaskesCategory): string {
  switch (category) {
    case 'rumahsakit':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
    case 'puskesmas':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';
    case 'klinik':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>';
    case 'apotek':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>';
    case 'lab_pmi':
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';
  }
}

function createFacilityDivIcon(category: FaskesCategory, isSelected: boolean, zoom: number): L.DivIcon {
  const meta = CATEGORY_MAP[category];
  const baseSize = zoom >= 11 ? 30 : zoom >= 8 ? 26 : 22;
  const size = isSelected ? baseSize + 6 : baseSize;

  return L.divIcon({
    className: 'faskes-marker-icon',
    html: `<div class="faskes-pin ${isSelected ? 'is-selected' : ''}" style="width:${size}px;height:${size}px;background-color:${meta.color};">${getCategorySvgGlyph(category)}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export function OpenMapCanvas({
  facilities,
  selectedFacility,
  onSelectFacility,
  flyToTarget,
  userLocation,
  onRequestUserLocation,
  locatingUser,
  onFetchOsmArea,
  loadingOsm,
  osmNotice,
  isPickingCoord,
  onPickCoord,
  onCancelPickCoord,
}: OpenMapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);

  const [basemap, setBasemap] = useState<BasemapId>('carto_light');
  const [currentZoom, setCurrentZoom] = useState<number>(INDONESIA_DEFAULT_ZOOM);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDONESIA_DEFAULT_CENTER,
      zoom: INDONESIA_DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 19,
      zoomControl: false,
      worldCopyJump: true,
    });

    const initialLayer = L.tileLayer(BASEMAPS.carto_light.url, {
      attribution: BASEMAPS.carto_light.attribution,
      maxZoom: BASEMAPS.carto_light.maxZoom,
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;
    tileLayerRef.current = initialLayer;
    markersLayerRef.current = markersGroup;

    // Ensure crisp sizing after mount
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Switch basemap tiles cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = BASEMAPS[basemap];
    const nextLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    nextLayer.bringToBack();
    tileLayerRef.current = nextLayer;
  }, [basemap]);

  // Handle pick-coordinate clicks on the map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      if (isPickingCoord) {
        onPickCoord(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [isPickingCoord, onPickCoord]);

  // Render facility markers
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;

    markersLayer.clearLayers();

    for (const facility of facilities) {
      const isSelected = selectedFacility?.id === facility.id;
      const icon = createFacilityDivIcon(facility.kategori, isSelected, currentZoom);

      const marker = L.marker([facility.lat, facility.lng], {
        icon,
        title: facility.nama,
        zIndexOffset: isSelected ? 1000 : facility.kategori === 'rumahsakit' ? 200 : 100,
      });

      marker.bindTooltip(
        `<div style="font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 12px; color: #0f172a;">${escapeHtml(facility.nama)}</div>
         <div style="font-size: 11px; color: #475569; margin-top: 2px;">${escapeHtml(CATEGORY_MAP[facility.kategori].label)} · ${escapeHtml(facility.kabKota)}</div>`,
        {
          direction: 'top',
          offset: [0, -14],
          opacity: 0.96,
        }
      );

      marker.on('click', () => {
        if (!isPickingCoord) {
          onSelectFacility(facility);
        }
      });

      marker.addTo(markersLayer);
    }
  }, [facilities, selectedFacility, currentZoom, isPickingCoord, onSelectFacility]);

  // Render user location marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const circle = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: '#0284c7',
        fillOpacity: 1,
      })
        .bindTooltip('Lokasi Anda Saat Ini', { direction: 'top', offset: [0, -10] })
        .addTo(map);
      userMarkerRef.current = circle;
    }
  }, [userLocation]);

  // Fly to selected facility or province target
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.flyTo([flyToTarget.lat, flyToTarget.lng], flyToTarget.zoom, {
      duration: 0.9,
      easeLinearity: 0.25,
    });
  }, [flyToTarget]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo(INDONESIA_DEFAULT_CENTER, INDONESIA_DEFAULT_ZOOM, { duration: 0.85 });
  };

  const handleFetchOsmClick = () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    onFetchOsmArea(
      {
        south: b.getSouth(),
        west: b.getWest(),
        north: b.getNorth(),
        east: b.getEast(),
      },
      map.getZoom()
    );
  };

  return (
    <div className="relative flex-1 h-full w-full overflow-hidden bg-slate-200">
      {/* Interactive Leaflet Map Mount */}
      <div
        ref={mapContainerRef}
        className={`h-full w-full ${isPickingCoord ? 'cursor-crosshair' : ''}`}
        aria-label="Peta interaktif fasilitas kesehatan Indonesia"
      />

      {/* Coordinate Picking Banner */}
      {isPickingCoord && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] flex items-center gap-3 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-lg border border-slate-700">
          <Crosshair className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="text-sm font-medium whitespace-nowrap">
            Klik titik lokasi fasilitas kesehatan pada peta
          </span>
          <button
            type="button"
            onClick={onCancelPickCoord}
            className="px-2.5 py-1 text-xs font-medium bg-slate-700 hover:bg-slate-600 rounded transition-colors whitespace-nowrap shrink-0"
          >
            Batal
          </button>
        </div>
      )}

      {/* Top-Left Action Bar: OSM Overpass Query & Geolocation */}
      <div className="absolute top-3 left-3 z-[400] flex flex-wrap items-center gap-2 max-w-[calc(100%-24px)]">
        <button
          type="button"
          onClick={handleFetchOsmClick}
          disabled={loadingOsm}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-teal-700/70 rounded-lg shadow-sm border border-teal-800/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Ambil data fasilitas kesehatan langsung dari OpenStreetMap (Overpass API) pada area peta saat ini"
        >
          {loadingOsm ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <DownloadCloud className="w-3.5 h-3.5" />
          )}
          <span>{loadingOsm ? 'Memuat OpenStreetMap...' : 'Muat Data OSM Area Ini'}</span>
        </button>

        <button
          type="button"
          onClick={onRequestUserLocation}
          disabled={locatingUser}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 rounded-lg shadow-sm border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Temukan lokasi Anda dan urutkan faskes terdekat"
        >
          {locatingUser ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5 text-slate-600" />
          )}
          <span>Lokasi Saya</span>
        </button>

        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 rounded-lg shadow-sm border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Kembalikan tampilan peta ke seluruh Nusantara"
        >
          <Compass className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden sm:inline">Seluruh Indonesia</span>
        </button>
      </div>

      {/* OSM Feedback Toast */}
      {osmNotice && (
        <div className="absolute top-14 left-3 z-[400] max-w-sm bg-white/95 backdrop-blur-sm text-slate-800 text-xs px-3.5 py-2 rounded-lg shadow-sm border border-slate-200">
          {osmNotice}
        </div>
      )}

      {/* Top-Right Basemap Selector */}
      <div className="hidden sm:flex absolute top-3 right-3 z-[400] items-center gap-1 p-1 bg-white/95 backdrop-blur-sm rounded-lg shadow-sm border border-slate-200">
        <Layers className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1 shrink-0" />
        {(Object.keys(BASEMAPS) as BasemapId[]).map((key) => {
          const active = basemap === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setBasemap(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {BASEMAPS[key].label}
            </button>
          );
        })}
      </div>

      {/* Bottom-Left Compact Legend & Coordinates */}
      <div className="hidden md:flex absolute bottom-7 left-3 z-[400] flex-col gap-1.5 bg-white/95 backdrop-blur-sm px-3 py-2.5 rounded-lg shadow-sm border border-slate-200">
        <div className="flex items-center gap-3.5">
          {CATEGORY_LIST.map((cat) => (
            <div key={cat.id} className="flex items-center gap-1.5 text-xs text-slate-700">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap font-medium">{cat.shortLabel}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono tabular-nums pt-1 border-t border-slate-100">
          <span>Zoom {currentZoom}</span>
          <span aria-hidden="true">·</span>
          <span>
            {cursorCoords
              ? `${cursorCoords.lat.toFixed(4)}, ${cursorCoords.lng.toFixed(4)}`
              : 'Indonesia (-2.4000, 118.0000)'}
          </span>
        </div>
      </div>

      {/* Bottom-Right Custom Zoom Controls */}
      <div className="absolute bottom-8 right-3 z-[400] flex flex-col bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 border-b border-slate-200 transition-colors cursor-pointer"
          aria-label="Perbesar peta"
          title="Perbesar peta"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          className="w-9 h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          aria-label="Perkecil peta"
          title="Perkecil peta"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
