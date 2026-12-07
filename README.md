# PetaFaskes Nusantara

**PetaFaskes Nusantara** adalah aplikasi peta terbuka (*open map*) dan **Free Open API** untuk data fasilitas kesehatan seluruh Indonesia—mencakup **Rumah Sakit (RSUP/RSUD/Swasta)**, **Puskesmas**, **Klinik**, **Apotek**, dan **Unit Donor Darah PMI / Laboratorium** di seluruh **38 provinsi Indonesia**.

Dibangun menggunakan **Leaflet**, **OpenStreetMap (Overpass API)**, **React**, **TypeScript**, dan **Express** tanpa memerlukan API key berbayar.

---

## Fitur Utama

- **Peta Terbuka Interaktif (Leaflet + OpenStreetMap)**
  - 4 pilihan peta dasar gratis: **Carto Voyager**, **OpenStreetMap Standard**, **Citra Satelit Esri**, dan **OpenTopoMap**.
  - Pin kategori yang dibedakan dengan warna dan ikon (Rumah Sakit, Puskesmas, Klinik, Apotek, PMI & Lab).
- **Cakupan 38 Provinsi Indonesia**
  - Dataset referensi awal mencakup 38 provinsi dari Aceh hingga Papua Selatan, lengkap dengan informasi kelas faskes, alamat, jam operasional, layanan IGD 24 jam, dan BPJS Kesehatan.
- **Integrasi OpenStreetMap Live (Overpass API)**
  - Tombol **Muat Data OSM Area Ini** untuk menarik titik rumah sakit, puskesmas, klinik, apotek, dan laboratorium terbaru langsung dari OpenStreetMap pada area peta yang sedang dilihat.
- **Pencarian Terdekat & Navigasi Rute**
  - Fitur **Lokasi Saya** menggunakan Geolocation API untuk mengurutkan fasilitas kesehatan terdekat (jarak Haversine) dan membuka rute langsung di OpenStreetMap.
- **Kontribusi Titik & Ekspor Data Terbuka**
  - Tambah titik faskes baru langsung dengan klik pada peta (*coordinate picker*) dan ekspor seluruh data terfilter ke format **GeoJSON (WGS84)** atau **CSV**.
- **Free Open API + OpenAPI 3.1.0**
  - REST API publik gratis tanpa autentikasi/API key, mendukung CORS lintas domain, keluaran JSON & GeoJSON, spesifikasi `/api/openapi.json`, serta playground interaktif langsung di dalam aplikasi.

---

## Teknologi

| Lapisan | Teknologi |
| :--- | :--- |
| Frontend | React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| Peta Terbuka | Leaflet, OpenStreetMap Tiles, CartoDB Voyager, Esri World Imagery, OpenTopoMap |
| Backend & API | Express, TypeScript (`tsx` / Node.js), OpenAPI 3.1.0 |
| Sumber Data | Dataset Referensi 38 Provinsi + Live OpenStreetMap Overpass API |

---

## Cara Menjalankan Secara Lokal

### Prasyarat
- Node.js versi **20+** atau **22+**
- npm

### Instalasi & Menjalankan Server Development
```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server full-stack (Frontend + Open API di port 3000)
npm run dev
```

Buka di browser:
- Aplikasi Peta: `http://localhost:3000`
- Dokumentasi Open API Standalone: `http://localhost:3000/api/docs`
- Skema OpenAPI 3.1 JSON: `http://localhost:3000/api/openapi.json`

### Build & Menjalankan Mode Produksi
```bash
# Build aset frontend ke folder dist/
npm run build

# Jalankan server produksi
NODE_ENV=production npm start
```

---

## Dokumentasi Free Open API

Seluruh endpoint bersifat **publik, gratis, read-only (`GET`)**, tanpa memerlukan API key.

### Daftar Endpoint

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Status kesehatan API dan ringkasan jumlah data |
| `GET` | `/api/v1/faskes` | Daftar fasilitas kesehatan dengan filter, paginasi, dan dukungan `format=geojson` |
| `GET` | `/api/v1/faskes/nearby` | Pencarian fasilitas terdekat berdasarkan `lat`, `lng`, dan `radius_km` |
| `GET` | `/api/v1/faskes/:id` | Detail lengkap satu fasilitas kesehatan berdasarkan ID |
| `GET` | `/api/v1/provinsi` | Daftar seluruh 38 provinsi beserta koordinat ibu kota dan jumlah faskes |
| `GET` | `/api/v1/stats` | Ringkasan statistik nasional per kategori dan wilayah kepulauan |
| `GET` | `/api/v1/osm/area` | Proxy langsung ke OpenStreetMap Overpass API untuk bounding box di Indonesia |
| `GET` | `/api/openapi.json` | Spesifikasi resmi **OpenAPI 3.1.0** (siap impor ke Postman/Insomnia/Swagger) |
| `GET` | `/api/docs` | Halaman dokumentasi API mandiri |

---

### Contoh Penggunaan API

#### 1. Ambil Rumah Sakit di Jawa Barat (JSON)
```bash
curl -s "http://localhost:3000/api/v1/faskes?kategori=rumahsakit&provinsi=Jawa%20Barat"
```

#### 2. Ambil Semua Puskesmas dalam Format GeoJSON (siap pakai di Leaflet / QGIS)
```bash
curl -s "http://localhost:3000/api/v1/faskes?kategori=puskesmas&format=geojson"
```

#### 3. Cari Faskes Terdekat dalam Radius 15 km dari Monas, Jakarta
```bash
curl -s "http://localhost:3000/api/v1/faskes/nearby?lat=-6.1754&lng=106.8272&radius_km=15&limit=10"
```

#### 4. Tarik Data Live OpenStreetMap pada Area Kota Tertentu
```bash
curl -s "http://localhost:3000/api/v1/osm/area?south=-6.21&west=106.82&north=-6.18&east=106.86"
```

> Catatan: Endpoint `/api/v1/osm/area` membatasi bounding box pada wilayah geografis Indonesia (`lat -12..7`, `lng 94..142`) dengan rentang maksimal `1.2` derajat per permintaan dan batas 20 permintaan/menit per IP untuk menjaga stabilitas server Overpass publik.

#### 5. Contoh Penggunaan di JavaScript / TypeScript
```ts
const response = await fetch('http://localhost:3000/api/v1/faskes?kategori=puskesmas&limit=10');
const { meta, data } = await response.json();
console.log(`Total ditemukan: ${meta.total}`, data);
```

---

## Parameter Query `/api/v1/faskes`

| Parameter | Tipe | Nilai / Contoh | Keterangan |
| :--- | :--- | :--- | :--- |
| `q` | `string` | `sardjito`, `gambir` | Pencarian nama, kota, alamat, atau layanan |
| `kategori` | `string` | `rumahsakit`, `puskesmas`, `klinik`, `apotek`, `lab_pmi` | Filter jenis faskes |
| `provinsi` | `string` | `DKI Jakarta`, `Bali`, `Papua Selatan` | Filter nama provinsi (38 provinsi) |
| `pulau` | `string` | `Sumatera`, `Jawa`, `Kalimantan`, `Sulawesi`, `Maluku`, `Papua`, `Bali & Nusa Tenggara` | Filter wilayah kepulauan |
| `igd` | `boolean` | `true` / `false` | Filter fasilitas dengan layanan IGD/UGD 24 Jam |
| `bpjs` | `boolean` | `true` / `false` | Filter fasilitas penerima BPJS Kesehatan |
| `format` | `string` | `json` (default) atau `geojson` | Format keluaran |
| `page` | `integer` | `1` | Halaman paginasi (khusus `format=json`) |
| `limit` | `integer` | `1`–`200` (default `50`) | Jumlah item per halaman |

---

## Struktur Proyek

```text
├── server.ts                         # Server Express + Free Open API v1 + Vite middleware
├── README.md                         # Dokumentasi proyek & Open API
├── index.html                        # Entry HTML & font
├── package.json                      # Konfigurasi skrip & dependensi
└── src/
    ├── App.tsx                       # Root aplikasi & navigasi workspace
    ├── types/faskes.ts               # Tipe TypeScript fasilitas kesehatan & kategori
    ├── data/
    │   ├── provinces.ts              # Metadata & koordinat 38 provinsi Indonesia
    │   └── faskesIndonesia.ts        # Dataset referensi fasilitas kesehatan nasional
    ├── services/
    │   └── overpass.ts               # Utilitas Overpass API, Haversine, ekspor GeoJSON & CSV
    ├── server/
    │   └── openapi.ts                # Generator spesifikasi OpenAPI 3.1.0
    └── components/
        ├── OpenMapCanvas.tsx         # Peta Leaflet multi-basemap & pin interaktif
        ├── MapSidebar.tsx            # Panel pencarian, filter & daftar faskes
        ├── FacilityDetailPanel.tsx   # Drawer detail faskes & rute OpenStreetMap
        ├── DirectoryTableView.tsx    # Tabel direktori sortable + ekspor GeoJSON/CSV
        ├── ProvinceAnalyticsView.tsx # Ringkasan sebaran 38 provinsi & 7 wilayah pulau
        ├── AboutDataView.tsx         # Playground Open API interaktif & dokumentasi
        └── AddFacilityModal.tsx      # Modal tambah titik faskes & picker koordinat peta
```

---

## Lisensi & Atribusi Data

- Kode aplikasi: **Apache-2.0**
- Data peta & fasilitas OpenStreetMap: **© OpenStreetMap contributors** di bawah lisensi [Open Database License (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/1-0/).
