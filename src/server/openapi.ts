export function buildOpenApiSpec(serverUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'PetaFaskes Nusantara Open API',
      version: '1.0.0',
      description:
        'API publik gratis tanpa API key untuk mengakses data fasilitas kesehatan seluruh Indonesia (Rumah Sakit, Puskesmas, Klinik, Apotek, dan PMI/Lab) di 38 provinsi, termasuk dukungan GeoJSON, pencarian terdekat (Haversine), dan proxy OpenStreetMap Overpass API.',
      license: {
        name: 'ODbL 1.0 (OpenStreetMap) & Apache-2.0',
        url: 'https://opendatacommons.org/licenses/odbl/1-0/',
      },
    },
    servers: [
      {
        url: serverUrl,
        description: 'Server aktif PetaFaskes Nusantara',
      },
    ],
    tags: [
      { name: 'Kesehatan Sistem', description: 'Status layanan dan ringkasan API' },
      { name: 'Fasilitas Kesehatan', description: 'Pencarian, filter, detail, dan GeoJSON faskes' },
      { name: 'Wilayah & Statistik', description: 'Daftar 38 provinsi dan statistik nasional' },
      { name: 'OpenStreetMap Live', description: 'Kueri langsung Overpass API untuk area Indonesia' },
    ],
    paths: {
      '/api/v1/health': {
        get: {
          tags: ['Kesehatan Sistem'],
          summary: 'Cek status API',
          description: 'Mengembalikan status ketersediaan API beserta jumlah data referensi yang aktif.',
          responses: {
            '200': {
              description: 'API aktif',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'ok' },
                      service: { type: 'string', example: 'PetaFaskes Nusantara Open API' },
                      version: { type: 'string', example: '1.0.0' },
                      authRequired: { type: 'boolean', example: false },
                      totalFacilities: { type: 'integer', example: 66 },
                      totalProvinces: { type: 'integer', example: 38 },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/v1/faskes': {
        get: {
          tags: ['Fasilitas Kesehatan'],
          summary: 'Daftar & filter fasilitas kesehatan seluruh Indonesia',
          description:
            'Mengambil daftar fasilitas kesehatan dengan filter pencarian teks, kategori, provinsi, pulau, IGD 24 jam, dan BPJS. Mendukung output JSON terpaginasi atau GeoJSON FeatureCollection.',
          parameters: [
            {
              name: 'q',
              in: 'query',
              description: 'Kata kunci pencarian (nama faskes, kota, alamat, layanan)',
              schema: { type: 'string', maxLength: 100 },
            },
            {
              name: 'kategori',
              in: 'query',
              description: 'Filter jenis faskes',
              schema: {
                type: 'string',
                enum: ['rumahsakit', 'puskesmas', 'klinik', 'apotek', 'lab_pmi'],
              },
            },
            {
              name: 'provinsi',
              in: 'query',
              description: 'Nama provinsi (misal: DKI Jakarta, Jawa Barat, Papua Selatan)',
              schema: { type: 'string' },
            },
            {
              name: 'pulau',
              in: 'query',
              description: 'Wilayah kepulauan',
              schema: {
                type: 'string',
                enum: [
                  'Sumatera',
                  'Jawa',
                  'Bali & Nusa Tenggara',
                  'Kalimantan',
                  'Sulawesi',
                  'Maluku',
                  'Papua',
                ],
              },
            },
            {
              name: 'igd',
              in: 'query',
              description: 'Filter hanya faskes dengan IGD/UGD 24 Jam (true/false)',
              schema: { type: 'boolean' },
            },
            {
              name: 'bpjs',
              in: 'query',
              description: 'Filter hanya faskes penerima BPJS Kesehatan (true/false)',
              schema: { type: 'boolean' },
            },
            {
              name: 'format',
              in: 'query',
              description: 'Format keluaran: json (default) atau geojson',
              schema: { type: 'string', enum: ['json', 'geojson'], default: 'json' },
            },
            {
              name: 'page',
              in: 'query',
              description: 'Nomor halaman (untuk format=json)',
              schema: { type: 'integer', minimum: 1, default: 1 },
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Jumlah data per halaman (maksimal 200)',
              schema: { type: 'integer', minimum: 1, maximum: 200, default: 50 },
            },
          ],
          responses: {
            '200': {
              description: 'Daftar fasilitas kesehatan dalam format JSON atau GeoJSON',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      meta: {
                        type: 'object',
                        properties: {
                          total: { type: 'integer' },
                          page: { type: 'integer' },
                          limit: { type: 'integer' },
                          totalPages: { type: 'integer' },
                        },
                      },
                      data: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/HealthcareFacility' },
                      },
                    },
                  },
                },
                'application/geo+json': {
                  schema: { $ref: '#/components/schemas/GeoJsonFeatureCollection' },
                },
              },
            },
          },
        },
      },
      '/api/v1/faskes/nearby': {
        get: {
          tags: ['Fasilitas Kesehatan'],
          summary: 'Cari fasilitas kesehatan terdekat berdasarkan koordinat',
          description:
            'Menghitung jarak Haversine (km) dari titik latitude/longitude pengguna dan mengembalikan fasilitas terdekat.',
          parameters: [
            {
              name: 'lat',
              in: 'query',
              required: true,
              description: 'Latitude titik acuan (-12 hingga 7)',
              schema: { type: 'number', example: -6.2088 },
            },
            {
              name: 'lng',
              in: 'query',
              required: true,
              description: 'Longitude titik acuan (94 hingga 142)',
              schema: { type: 'number', example: 106.8456 },
            },
            {
              name: 'radius_km',
              in: 'query',
              description: 'Radius pencarian dalam kilometer (0.5 hingga 500, default 50)',
              schema: { type: 'number', minimum: 0.5, maximum: 500, default: 50 },
            },
            {
              name: 'kategori',
              in: 'query',
              description: 'Filter jenis fasilitas kesehatan',
              schema: {
                type: 'string',
                enum: ['rumahsakit', 'puskesmas', 'klinik', 'apotek', 'lab_pmi'],
              },
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Jumlah maksimal hasil (default 20, maks 100)',
              schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            },
          ],
          responses: {
            '200': {
              description: 'Daftar fasilitas terdekat beserta jarak dalam kilometer',
            },
            '400': {
              description: 'Parameter lat/lng tidak valid atau di luar wilayah Indonesia',
            },
          },
        },
      },
      '/api/v1/faskes/{id}': {
        get: {
          tags: ['Fasilitas Kesehatan'],
          summary: 'Detail satu fasilitas kesehatan berdasarkan ID',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'ID fasilitas kesehatan (misal: rs-dki-rscm)',
              schema: { type: 'string', example: 'rs-dki-rscm' },
            },
          ],
          responses: {
            '200': {
              description: 'Detail lengkap fasilitas kesehatan',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: { $ref: '#/components/schemas/HealthcareFacility' },
                    },
                  },
                },
              },
            },
            '404': { description: 'Fasilitas kesehatan tidak ditemukan' },
          },
        },
      },
      '/api/v1/provinsi': {
        get: {
          tags: ['Wilayah & Statistik'],
          summary: 'Daftar seluruh 38 provinsi Indonesia beserta jumlah faskes',
          parameters: [
            {
              name: 'pulau',
              in: 'query',
              description: 'Filter provinsi berdasarkan wilayah kepulauan',
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': {
              description: 'Daftar provinsi beserta koordinat ibu kota dan jumlah faskes',
            },
          },
        },
      },
      '/api/v1/stats': {
        get: {
          tags: ['Wilayah & Statistik'],
          summary: 'Ringkasan statistik fasilitas kesehatan nasional',
          description:
            'Agregasi jumlah fasilitas berdasarkan kategori, wilayah kepulauan, ketersediaan IGD 24 Jam, dan BPJS.',
          responses: {
            '200': {
              description: 'Objek statistik nasional',
            },
          },
        },
      },
      '/api/v1/osm/area': {
        get: {
          tags: ['OpenStreetMap Live'],
          summary: 'Ambil data fasilitas kesehatan langsung dari OpenStreetMap (Overpass API)',
          description:
            'Proxy aman ke Overpass API untuk menarik node/way RS, Puskesmas, Klinik, Apotek, dan Lab di dalam bounding box wilayah Indonesia (maksimal rentang 1.2 derajat per kueri).',
          parameters: [
            { name: 'south', in: 'query', required: true, schema: { type: 'number', example: -6.24 } },
            { name: 'west', in: 'query', required: true, schema: { type: 'number', example: 106.79 } },
            { name: 'north', in: 'query', required: true, schema: { type: 'number', example: -6.16 } },
            { name: 'east', in: 'query', required: true, schema: { type: 'number', example: 106.88 } },
            {
              name: 'format',
              in: 'query',
              schema: { type: 'string', enum: ['json', 'geojson'], default: 'json' },
            },
          ],
          responses: {
            '200': { description: 'Data fasilitas kesehatan terbaru dari OpenStreetMap' },
            '400': { description: 'Bounding box tidak valid atau terlalu luas' },
            '429': { description: 'Batas permintaan terlalu cepat (rate limit)' },
            '502': { description: 'Server Overpass OpenStreetMap sedang sibuk' },
          },
        },
      },
      '/api/openapi.json': {
        get: {
          tags: ['Kesehatan Sistem'],
          summary: 'Spesifikasi OpenAPI 3.1.0 (JSON)',
          description: 'Dokumen skema OpenAPI 3.1.0 yang dapat diimpor ke Postman, Insomnia, atau Swagger UI.',
          responses: {
            '200': { description: 'Dokumen JSON OpenAPI 3.1.0' },
          },
        },
      },
    },
    components: {
      schemas: {
        HealthcareFacility: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'rs-dki-rscm' },
            nama: { type: 'string', example: 'RSUPN Dr. Cipto Mangunkusumo (RSCM)' },
            kategori: {
              type: 'string',
              enum: ['rumahsakit', 'puskesmas', 'klinik', 'apotek', 'lab_pmi'],
            },
            kelas: { type: 'string', example: 'Kelas A' },
            provinsi: { type: 'string', example: 'DKI Jakarta' },
            kabKota: { type: 'string', example: 'Jakarta Pusat' },
            pulau: { type: 'string', example: 'Jawa' },
            alamat: { type: 'string' },
            lat: { type: 'number', example: -6.1976 },
            lng: { type: 'number', example: 106.8469 },
            telepon: { type: 'string', nullable: true },
            jamOperasional: { type: 'string', example: '24 Jam' },
            igd24Jam: { type: 'boolean' },
            bpjs: { type: 'boolean' },
            layanan: { type: 'array', items: { type: 'string' } },
            sumber: { type: 'string', enum: ['referensi', 'osm', 'komunitas'] },
          },
        },
        GeoJsonFeatureCollection: {
          type: 'object',
          properties: {
            type: { type: 'string', example: 'FeatureCollection' },
            features: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', example: 'Feature' },
                  geometry: {
                    type: 'object',
                    properties: {
                      type: { type: 'string', example: 'Point' },
                      coordinates: {
                        type: 'array',
                        items: { type: 'number' },
                        example: [106.8469, -6.1976],
                      },
                    },
                  },
                  properties: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  };
}
