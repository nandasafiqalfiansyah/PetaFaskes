export type FaskesCategory =
  | 'rumahsakit'
  | 'puskesmas'
  | 'klinik'
  | 'apotek'
  | 'lab_pmi';

export type IslandRegion =
  | 'Sumatera'
  | 'Jawa'
  | 'Bali & Nusa Tenggara'
  | 'Kalimantan'
  | 'Sulawesi'
  | 'Maluku'
  | 'Papua';

export type DataSource = 'referensi' | 'osm' | 'komunitas';

export type BasemapId = 'carto_light' | 'osm_standard' | 'satellite' | 'topo';

export interface HealthcareFacility {
  id: string;
  nama: string;
  kategori: FaskesCategory;
  kelas: string;
  provinsi: string;
  kabKota: string;
  pulau: IslandRegion;
  alamat: string;
  lat: number;
  lng: number;
  telepon?: string;
  jamOperasional: string;
  igd24Jam: boolean;
  bpjs: boolean;
  layanan: string[];
  sumber: DataSource;
  osmId?: string;
  website?: string;
}

export interface ProvinceMeta {
  nama: string;
  pulau: IslandRegion;
  ibukota: string;
  lat: number;
  lng: number;
  zoom: number;
}

export interface CategoryMeta {
  id: FaskesCategory;
  label: string;
  shortLabel: string;
  color: string;
  bgSoft: string;
  textColor: string;
  description: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: 'rumahsakit',
    label: 'Rumah Sakit',
    shortLabel: 'RS',
    color: '#DC2626',
    bgSoft: '#FEF2F2',
    textColor: '#B91C1C',
    description: 'RSUP, RSUD, dan rumah sakit rujukan umum maupun khusus',
  },
  {
    id: 'puskesmas',
    label: 'Puskesmas',
    shortLabel: 'Puskesmas',
    color: '#0F766E',
    bgSoft: '#F0FDFA',
    textColor: '#0F766E',
    description: 'Pusat Kesehatan Masyarakat tingkat kecamatan & rawat inap',
  },
  {
    id: 'klinik',
    label: 'Klinik',
    shortLabel: 'Klinik',
    color: '#2563EB',
    bgSoft: '#EFF6FF',
    textColor: '#1D4ED8',
    description: 'Klinik pratama, klinik utama, dan balai pengobatan',
  },
  {
    id: 'apotek',
    label: 'Apotek',
    shortLabel: 'Apotek',
    color: '#D97706',
    bgSoft: '#FFFBEB',
    textColor: '#B45309',
    description: 'Layanan kefarmasian, resep dokter, dan obat esensial',
  },
  {
    id: 'lab_pmi',
    label: 'PMI & Lab',
    shortLabel: 'PMI & Lab',
    color: '#4F46E5',
    bgSoft: '#EEF2FF',
    textColor: '#4338CA',
    description: 'Unit Donor Darah PMI dan laboratorium klinik diagnostik',
  },
];

export const CATEGORY_MAP: Record<FaskesCategory, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FaskesCategory, CategoryMeta>
);

export const ISLAND_REGIONS: IslandRegion[] = [
  'Sumatera',
  'Jawa',
  'Bali & Nusa Tenggara',
  'Kalimantan',
  'Sulawesi',
  'Maluku',
  'Papua',
];
