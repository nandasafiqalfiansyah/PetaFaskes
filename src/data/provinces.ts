import { ProvinceMeta } from '../types/faskes';

export const PROVINCES_INDONESIA: ProvinceMeta[] = [
  // Sumatera (10)
  { nama: 'Aceh', pulau: 'Sumatera', ibukota: 'Banda Aceh', lat: 5.5483, lng: 95.3238, zoom: 9 },
  { nama: 'Sumatera Utara', pulau: 'Sumatera', ibukota: 'Medan', lat: 3.5952, lng: 98.6722, zoom: 9 },
  { nama: 'Sumatera Barat', pulau: 'Sumatera', ibukota: 'Padang', lat: -0.9471, lng: 100.4172, zoom: 9 },
  { nama: 'Riau', pulau: 'Sumatera', ibukota: 'Pekanbaru', lat: 0.5071, lng: 101.4478, zoom: 9 },
  { nama: 'Kepulauan Riau', pulau: 'Sumatera', ibukota: 'Tanjung Pinang', lat: 1.0456, lng: 104.0305, zoom: 9 },
  { nama: 'Jambi', pulau: 'Sumatera', ibukota: 'Jambi', lat: -1.6101, lng: 103.6131, zoom: 9 },
  { nama: 'Sumatera Selatan', pulau: 'Sumatera', ibukota: 'Palembang', lat: -2.9761, lng: 104.7754, zoom: 9 },
  { nama: 'Kepulauan Bangka Belitung', pulau: 'Sumatera', ibukota: 'Pangkal Pinang', lat: -2.1316, lng: 106.1169, zoom: 9 },
  { nama: 'Bengkulu', pulau: 'Sumatera', ibukota: 'Bengkulu', lat: -3.7928, lng: 102.2608, zoom: 9 },
  { nama: 'Lampung', pulau: 'Sumatera', ibukota: 'Bandar Lampung', lat: -5.4292, lng: 105.261, zoom: 9 },

  // Jawa (6)
  { nama: 'DKI Jakarta', pulau: 'Jawa', ibukota: 'Jakarta', lat: -6.2088, lng: 106.8456, zoom: 11 },
  { nama: 'Banten', pulau: 'Jawa', ibukota: 'Serang', lat: -6.1201, lng: 106.1503, zoom: 10 },
  { nama: 'Jawa Barat', pulau: 'Jawa', ibukota: 'Bandung', lat: -6.9175, lng: 107.6191, zoom: 9 },
  { nama: 'Jawa Tengah', pulau: 'Jawa', ibukota: 'Semarang', lat: -6.9932, lng: 110.4203, zoom: 9 },
  { nama: 'DI Yogyakarta', pulau: 'Jawa', ibukota: 'Yogyakarta', lat: -7.7956, lng: 110.3695, zoom: 11 },
  { nama: 'Jawa Timur', pulau: 'Jawa', ibukota: 'Surabaya', lat: -7.2575, lng: 112.7521, zoom: 9 },

  // Bali & Nusa Tenggara (3)
  { nama: 'Bali', pulau: 'Bali & Nusa Tenggara', ibukota: 'Denpasar', lat: -8.65, lng: 115.2167, zoom: 10 },
  { nama: 'Nusa Tenggara Barat', pulau: 'Bali & Nusa Tenggara', ibukota: 'Mataram', lat: -8.5833, lng: 116.1167, zoom: 9 },
  { nama: 'Nusa Tenggara Timur', pulau: 'Bali & Nusa Tenggara', ibukota: 'Kupang', lat: -10.1772, lng: 123.607, zoom: 8 },

  // Kalimantan (5)
  { nama: 'Kalimantan Barat', pulau: 'Kalimantan', ibukota: 'Pontianak', lat: -0.0263, lng: 109.3425, zoom: 8 },
  { nama: 'Kalimantan Tengah', pulau: 'Kalimantan', ibukota: 'Palangka Raya', lat: -2.2161, lng: 113.9135, zoom: 8 },
  { nama: 'Kalimantan Selatan', pulau: 'Kalimantan', ibukota: 'Banjarbaru', lat: -3.3194, lng: 114.5908, zoom: 9 },
  { nama: 'Kalimantan Timur', pulau: 'Kalimantan', ibukota: 'Samarinda', lat: -0.5022, lng: 117.1536, zoom: 8 },
  { nama: 'Kalimantan Utara', pulau: 'Kalimantan', ibukota: 'Tanjung Selor', lat: 2.8441, lng: 117.3652, zoom: 8 },

  // Sulawesi (6)
  { nama: 'Sulawesi Utara', pulau: 'Sulawesi', ibukota: 'Manado', lat: 1.4748, lng: 124.8421, zoom: 9 },
  { nama: 'Gorontalo', pulau: 'Sulawesi', ibukota: 'Gorontalo', lat: 0.5435, lng: 123.0568, zoom: 9 },
  { nama: 'Sulawesi Tengah', pulau: 'Sulawesi', ibukota: 'Palu', lat: -0.8917, lng: 119.8707, zoom: 9 },
  { nama: 'Sulawesi Barat', pulau: 'Sulawesi', ibukota: 'Mamuju', lat: -2.6748, lng: 118.8885, zoom: 9 },
  { nama: 'Sulawesi Selatan', pulau: 'Sulawesi', ibukota: 'Makassar', lat: -5.1477, lng: 119.4327, zoom: 9 },
  { nama: 'Sulawesi Tenggara', pulau: 'Sulawesi', ibukota: 'Kendari', lat: -3.9985, lng: 122.5129, zoom: 9 },

  // Maluku (2)
  { nama: 'Maluku', pulau: 'Maluku', ibukota: 'Ambon', lat: -3.6954, lng: 128.1814, zoom: 9 },
  { nama: 'Maluku Utara', pulau: 'Maluku', ibukota: 'Ternate', lat: 0.7893, lng: 127.387, zoom: 9 },

  // Papua (6)
  { nama: 'Papua', pulau: 'Papua', ibukota: 'Jayapura', lat: -2.5337, lng: 140.7181, zoom: 9 },
  { nama: 'Papua Barat', pulau: 'Papua', ibukota: 'Manokwari', lat: -0.8615, lng: 134.062, zoom: 9 },
  { nama: 'Papua Barat Daya', pulau: 'Papua', ibukota: 'Sorong', lat: -0.8762, lng: 131.2558, zoom: 9 },
  { nama: 'Papua Tengah', pulau: 'Papua', ibukota: 'Nabire', lat: -3.3633, lng: 135.4959, zoom: 9 },
  { nama: 'Papua Pegunungan', pulau: 'Papua', ibukota: 'Wamena', lat: -4.0994, lng: 138.9475, zoom: 9 },
  { nama: 'Papua Selatan', pulau: 'Papua', ibukota: 'Merauke', lat: -8.4932, lng: 140.4018, zoom: 9 },
];

export const PROVINCE_MAP: Record<string, ProvinceMeta> = PROVINCES_INDONESIA.reduce(
  (acc, prov) => {
    acc[prov.nama] = prov;
    return acc;
  },
  {} as Record<string, ProvinceMeta>
);

export const INDONESIA_DEFAULT_CENTER: [number, number] = [-2.4, 118.0];
export const INDONESIA_DEFAULT_ZOOM = 5;
