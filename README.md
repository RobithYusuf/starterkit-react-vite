# React Vite Admin Panel Starterkit

Admin panel siap pakai dengan React 19, Vite 8, dan [Refine](https://refine.dev). Langsung jalan tanpa backend (data contoh di browser), lalu tinggal ganti satu variabel untuk memakai API kamu sendiri. Kontrak API-nya mengikuti gaya Laravel + Sanctum.

## Fitur

- **Login dan hak akses per role.** Menu, tombol, dan halaman mengikuti permission. Halaman tanpa izin menampilkan 403.
- **Users.** Tambah, ubah, lihat, hapus, hapus massal, cari, filter, urutkan, dan ekspor CSV. Kondisi tabel tersimpan di URL, jadi bisa dibagikan.
- **Roles.** Matriks permission per resource. Role bawaan dan role yang masih dipakai terlindungi.
- **Settings.** Nama situs, logo, warna aksen, SMTP, dan notifikasi.
- **Profil.** Ubah data diri, foto, dan password.
- **Command palette** (`Ctrl+K` / `⌘K`), mode terang/gelap/sistem, dan sidebar yang bisa diciutkan.
- **Peringatan sebelum isian form hilang**, baik saat menutup tab maupun pindah halaman.
- **Tiga sumber data:** `demo`, `dummyjson`, dan `rest`.
- **Siap deploy:** image nginx non-root, Content-Security-Policy, health check, GitHub Actions, dan Dependabot.

## Tech stack

React 19 · Vite 8 · TypeScript 6 · Tailwind CSS 4 · Refine 5 · TanStack Query 5 · React Router 7 · Radix UI · React Hook Form + Zod · Zustand · Tiptap · Vitest + Testing Library

## Mulai

Butuh Node.js 22.22.2 atau lebih baru (`.nvmrc` memakai 26).

```bash
git clone https://github.com/RobithYusuf/starterkit-react-vite.git
cd starterkit-react-vite
npm install
npm run dev
```

Buka `http://localhost:3002`. File `.env` tidak wajib. Kalau ingin mengubah konfigurasi: `cp .env.example .env`.

### Akun demo

Semua akun memakai password `password`.

| Email | Role | Akses |
| --- | --- | --- |
| `admin@example.com` | super-admin | Semuanya |
| `manager@example.com` | admin | Kelola user dan settings, lihat role |
| `editor@example.com` | editor | Contoh role buatan sendiri |
| `user@example.com` | user | Dashboard saja |

Data demo tersimpan di `localStorage` browser. Kembalikan ke awal lewat **Profile → Reset demo data**.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server development di port 3002 |
| `npm run check` | Type check, lint, dan semua test |
| `npm run build` | Type check, lalu build ke `dist/` |
| `npm run preview` | Menjalankan hasil build |
| `npm run test:watch` | Test berjalan ulang saat file berubah |

## Konfigurasi

| Variabel | Nilai | Bawaan |
| --- | --- | --- |
| `VITE_DATA_PROVIDER` | `demo`, `dummyjson`, `rest` | `demo` |
| `VITE_AUTH_PROVIDER` | `demo`, `rest` | mengikuti data provider |
| `VITE_AUTH_MODE` | `cookie`, `token` | `cookie` |
| `VITE_API_URL` | URL dasar REST API | `http://localhost:8000/api/v1` |
| `VITE_BACKEND_URL` | Alamat backend untuk cookie CSRF dan gambar | domain dari `VITE_API_URL` |

Nilainya dibaca **saat build** dan divalidasi di `src/config/env.ts`. Mengganti alamat API berarti build ulang. Semua variabel `VITE_` ikut masuk ke bundle publik, jadi **jangan pernah menaruh rahasia di sana**.

## Menghubungkan ke backend

```dotenv
VITE_DATA_PROVIDER=rest
VITE_API_URL=https://api.example.com/api/v1
VITE_BACKEND_URL=https://api.example.com
```

Endpoint yang dipakai, relatif terhadap `VITE_API_URL`:

| Endpoint | Keterangan |
| --- | --- |
| `POST /auth/login` | `{ email, password }`. Mode token membalas `{ data: { token } }` |
| `POST /auth/logout` | |
| `GET /auth/me` | `{ data: { user, permissions: ["users.view", …] } }`. `["*"]` berarti semua akses |
| `PUT /auth/password` | `{ current_password, password, password_confirmation }` |
| `GET /users?page=1&per_page=10&search=ana&role=admin&sort=-created_at` | `{ data: [...], meta: { total } }` atau `{ data: [...], total }` |
| `GET`, `PUT`, `DELETE /users/{id}` dan `POST /users` | `{ data: {...} }`. `DELETE` boleh membalas 204 |
| `/roles` | Pola yang sama. Setiap role membawa `permissions` dan `users_count` |
| `GET /settings/public` | Nama, logo, dan warna. Harus bisa dibaca **tanpa login** |
| `GET`, `PUT /settings/{general,mail,notifications}` | `PUT` bisa berisi sebagian field saja |
| `POST /upload` | Multipart, membalas `{ data: { url } }` |

- **Mode cookie (disarankan):** sebelum login, aplikasi memanggil `GET {VITE_BACKEND_URL}/sanctum/csrf-cookie`. Di Laravel, isi `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN`, dan aktifkan `supports_credentials` pada CORS.
- **Mode token:** token disimpan di `sessionStorage`, jadi bisa dibaca script apa pun di halaman. Pakai hanya kalau cookie tidak memungkinkan.
- **Error validasi:** balas 422 dengan `{ message, errors: { field: ["pesan"] } }` supaya pesannya muncul di field yang tepat.
- **Sesi habis:** balas 401 atau 419. Status lain tidak mengeluarkan pengguna.
- **Profil:** pengguna harus boleh mengubah `name`, `phone`, dan `avatar_url` miliknya lewat `PUT /users/{id}` walau tanpa `users.update`. Abaikan `role` dan `status` pada permintaan itu.

Format API berbeda? Cukup ubah `src/providers/data/rest.ts` dan `src/providers/auth/rest.ts`. Halaman tidak perlu disentuh.

## Struktur folder

```
src/
├── components/
│   ├── layout/        # Header, sidebar
│   ├── ui/            # Komponen dasar: button, dialog, form-field, ...
│   └── ...            # data-table, list-filters, command-palette, ...
├── config/            # env, permissions, resources, navigation
├── hooks/             # use-resource-table, use-unsaved-changes, ...
├── lib/               # HTTP client, CSV, URL aman, database demo
├── pages/             # dashboard, users, roles, settings, profile, login, errors
├── providers/
│   ├── auth/          # demo, rest
│   └── data/          # demo, dummyjson, rest
├── stores/            # Tema dan toast
├── test/              # Setup dan helper test
└── App.tsx            # Routing
```

## Menambah resource baru

Contoh: `products`.

1. **Permission** di `src/config/permissions.ts`. Otomatis muncul di form role.
   ```ts
   { resource: 'products', label: 'Products', actions: ['view', 'create', 'update', 'delete'] },
   ```
2. **Resource** di `src/config/resources.ts`. Namanya harus sama dengan endpoint API.
   ```ts
   { name: 'products', list: '/products', create: '/products/create', edit: '/products/edit/:id' },
   ```
3. **Menu** di `src/config/navigation.ts`. Dipakai sidebar, command palette, dan judul tab.
   ```ts
   { title: 'Products', href: '/products', icon: Package, resource: 'products' },
   ```
4. **Halaman** di `src/pages/products/`. Contoh daftar paling sederhana:
   ```tsx
   export default function ProductList() {
     const table = useResourceTable<Product>({ resource: 'products' });
     return (
       <div className="space-y-6">
         <PageHeader title="Products" />
         <ListFilters table={table} searchLabel="Search products" />
         <DataTable
           table={table}
           columns={[{ key: 'name', header: 'Name', sortable: true }]}
           label="Products"
           getRowLabel={(product) => product.name}
           empty={{ title: 'No products yet' }}
         />
       </div>
     );
   }
   ```
   Untuk form, contoh terlengkap ada di `src/pages/roles/role-form.tsx`.
5. **Route** di `src/App.tsx`:
   ```tsx
   <Route path="products" element={<Guard resource="products" action="list"><ProductList /></Guard>} />
   ```

Provider `rest` langsung bekerja untuk resource baru. Untuk provider `demo`, tambahkan datanya di `src/lib/demo-db.ts` dan `src/providers/data/demo.ts`.

## Keamanan

- **Pemeriksaan hak akses di frontend hanya untuk tampilan.** Backend wajib memeriksa ulang setiap permintaan, termasuk siapa yang boleh memberi role tertentu.
- **Cegah kenaikan hak akses di backend.** Tolak perubahan pada user atau role yang izinnya melebihi izin pelaku, dan tolak pergantian role sendiri. Contoh aturannya ada di `src/providers/data/demo.ts`.
- **Login demo bukan keamanan sungguhan.** Kombinasi login demo dengan data `rest` ditolak saat aplikasi dimulai.
- `?next=` di halaman login hanya menerima alamat di dalam aplikasi.
- Upload menolak SVG karena bisa berisi script. Backend tetap harus memeriksa isi file.
- Ekspor CSV menetralkan sel yang bisa dijalankan sebagai rumus di Excel.
- `RichTextEditor` menghasilkan HTML. Bersihkan di backend atau dengan DOMPurify sebelum menampilkannya.

## Deploy dengan Docker

```bash
docker build -f Dockerfile.production \
  --build-arg VITE_DATA_PROVIDER=rest \
  --build-arg VITE_API_URL=https://api.example.com/api/v1 \
  --build-arg VITE_BACKEND_URL=https://api.example.com \
  -t admin-panel .
docker run --rm -p 127.0.0.1:8080:8080 admin-panel
```

Atau isi `.env`, lalu `docker compose --profile production up --build web`.

- Container mendengarkan di port 8080 sebagai pengguna non-root. Taruh reverse proxy dengan HTTPS di depannya, dan kirim header HSTS dari sana.
- Content-Security-Policy dibuat saat build dari alamat API kamu. Kalau halaman perlu memuat sesuatu dari domain lain, ubah `nginx.conf`.
- Tanpa Docker, sajikan `dist/` dan arahkan semua route ke `index.html`. Salin juga header keamanan dari `nginx.conf`.

Untuk development di dalam container: `docker compose up --build -V`, lalu buka `http://localhost:3002`. Opsi `-V` memperbarui `node_modules` di container setelah dependensi berubah.

## Lisensi

MIT License. Silakan gunakan untuk project pribadi maupun komersial.

## Author

**Sanggar Koding**
- GitHub: [@RobithYusuf](https://github.com/RobithYusuf)
- Website: [sanggarkoding.com](https://sanggarkoding.com)
