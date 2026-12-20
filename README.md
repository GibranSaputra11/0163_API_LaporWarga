# LaporWarga — Backend REST API

Layanan backend REST API untuk aplikasi **LaporWarga (Sistem Pelaporan dan Pemantauan Masalah Lingkungan Dusun)** yang disusun berdasarkan dokumen spesifikasi `SRS-LAPORWARGA-v2.0` untuk proyek akhir mata kuliah Pengembangan Web Service (PWS) dan Pengembangan Aplikasi Mobile (PAM) — Program Studi Teknologi Informasi, Universitas Muhammadiyah Yogyakarta.

---

## 1. Tech Stack & Arsitektur

- **Runtime & Framework:** Node.js + Express.js
- **Database & ORM:** PostgreSQL + Sequelize ORM (mendukung **PostgreSQL lokal** dan **Supabase Cloud Database**)
- **Keamanan:** `bcrypt` password hashing, JWT Access Token + Refresh Token, serta Role-Based Access Control (`WARGA` & `PAK_DUKUH`)
- **Upload File:** `multer` (*memory storage*) + dual-driver storage (`local` untuk pengujian lokal PAM, `supabase` untuk deployment Vercel PWS)
- **Dokumentasi API:** OpenAPI 3.0.3 / Swagger UI (`/api-docs` & `/openapi.json`)
- **Deployment:** Vercel Serverless (`module.exports = app`)

---

## 2. Akun Seeder & Data Bawaan

Seeder otomatis (`npm run seed` / dijalankan otomatis saat inisialisasi database pertama kali) menyediakan:
- **4 Kategori Masalah Bawaan (`REQ-LPR-02`):**
  1. Infrastruktur & Fasilitas Umum
  2. Kebersihan & Lingkungan
  3. Keamanan & Ketertiban Sosial
  4. Bencana & Kondisi Darurat Lokal
- **Akun Administrator Wilayah (`REQ-AUTH-03`):**
  - **Email:** `pakdukuh@gmail.com`
  - **Password:** `12345678`
  - **Peran:** `PAK_DUKUH`

---

## 3. Cara Menjalankan

### A. Mode Lokal (Pengujian Aplikasi Mobile PAM)
1. Install dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, pastikan database PostgreSQL lokal (`laporwarga_db`) sudah dibuat, lalu sesuaikan `DB_USER`, `DB_PASS`, `JWT_SECRET`, dan `JWT_REFRESH_SECRET` dengan `NODE_ENV=development` dan `STORAGE_DRIVER=local`.
3. Jalankan server:
   ```bash
   npm run dev
   ```
4. Akses lokal:
   - Swagger UI: `http://localhost:3000/api-docs`
   - Spesifikasi OpenAPI JSON: `http://localhost:3000/openapi.json`
   - Android Emulator: `http://10.0.2.2:3000/api/`

### B. Pengujian Melalui Swagger UI
1. Buka `/api-docs` (lokal maupun Vercel).
2. Jalankan `POST /auth/login` menggunakan akun seeder Pak Dukuh (`pakdukuh@gmail.com` / `12345678`) atau daftar akun Warga baru melalui `POST /auth/register`.
3. Salin nilai `access_token` dari response, klik tombol **Authorize**, tempelkan token (tanpa awalan `Bearer `), lalu klik **Authorize**.
4. Seluruh 20 endpoint terproteksi (Kategori, Laporan multipart foto, Kelola Pak Dukuh, Banner Tindak Lanjut, Komentar, dan Voting) siap diuji langsung dari Swagger UI.

### C. Mode Deployment (Vercel + Supabase — PWS)
1. Buat project baru di **Supabase**, salin *Connection String* PostgreSQL (Transaction/Session Pooler) ke `POSTGRES_URL`.
2. Di menu **Storage** Supabase, buat bucket baru bernama **`laporan-foto`** dan aktifkan opsi **Public bucket**.
3. Hubungkan repository `0163_LaporWarga_PWS` ke **Vercel**, lalu atur Environment Variables berikut:
   - `NODE_ENV=production`
   - `POSTGRES_URL=<connection-string-supabase>`
   - `JWT_SECRET=<secret-access>`
   - `JWT_EXPIRES=15m`
   - `JWT_REFRESH_SECRET=<secret-refresh>`
   - `JWT_REFRESH_EXPIRES=7d`
   - `STORAGE_DRIVER=supabase`
   - `SUPABASE_URL=<url-project-supabase>`
   - `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
   - `SUPABASE_BUCKET=laporan-foto`
4. Setelah deploy selesai, layanan online dapat diakses di:
   - **Base URL:** `https://0163-lapor-warga-pws.vercel.app`
   - **Swagger UI Online:** `https://0163-lapor-warga-pws.vercel.app/api-docs`
   - **OpenAPI JSON:** `https://0163-lapor-warga-pws.vercel.app/openapi.json`

---

## 4. Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan proyek backend **LaporWarga** berdasarkan riwayat git commit:

### Minggu 1 (16 Desember 2026 – 22 Desember 2026)

- **Inisialisasi & Konfigurasi Lingkungan** (`f5c9ce2`, `59d096e`, `be119ed`, `645b108`): Initial setup Express.js + Sequelize, konfigurasi dual-environment PostgreSQL lokal (`development`) & Supabase (`production`), `.env.example`, `vercel.json`, `.gitignore`, dan entry point server kompatibel lokal & Vercel.
- **Pemodelan Basis Data & Seeder** (`e05432d`, `171bf2b`, `71280eb`, `2e6ba0b`): Implementasi 6 model Sequelize (`user`, `kategori`, `laporan`, `tindak_lanjut`, `komentar`, `voting`) lengkap dengan relasi dan `ON DELETE CASCADE` sesuai Kamus Data SRS, serta seeder 4 kategori bawaan & akun `PAK_DUKUH`.
- **Sistem Autentikasi, JWT & RBAC** (`86029ca`, `5d02c43`, `2c055c4`, `6b67c7d`, `b0da2a4`): Implementasi middleware verifikasi JWT (`authMiddleware`), middleware otorisasi peran (`roleMiddleware`), endpoint `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`, validator input terpusat (nomor telepon Indonesia, larangan simbol berbahaya, minimal kata), serta smoke test otomatis (`npm test`).
- **Penyimpanan Foto Dual-Driver & Upload Multer** (`0754284`, `604157f`): Implementasi validasi berkas gambar JPG/PNG (maks. 5 MB) melalui Multer *memory storage* serta layanan penyimpanan dual-driver (`local` di folder `uploads/` untuk pengujian lokal dan `supabase` untuk deployment Vercel).
- **API Kategori & Manajemen Laporan Warga** (`86aed7c`, `10b878b`, `e65cec2`, `7d70139`, `cb9a849`): Implementasi daftar 4 kategori (`GET /api/kategori`), Beranda publik dengan pencarian kata kunci, filter kategori & pengurutan (`GET /api/laporan`), daftar laporan pribadi beserta ringkasan 4 status (`GET /api/laporan/saya`), detail laporan publik (`GET /api/laporan/:id`), buat laporan dengan foto (`POST /api/laporan`), edit khusus status `MENUNGGU` (`PUT /api/laporan/:id`), hapus laporan + foto (`DELETE /api/laporan/:id`), serta pengujian validasi & proteksi RBAC.
- **API Kelola Pak Dukuh, Banner Tindak Lanjut, Diskusi & Voting** (`bf9f62b`, `3dadf9f`, `11f90b9`, `51e1611`, `7f60a35`, `77d54d7`, `80f51d8`): Implementasi antrean kelola berbasis status & kontak privat pelapor (`GET /api/laporan/kelola`, `GET /api/laporan/kelola/:id`, `PATCH /api/laporan/:id/status`), pengelolaan maks. 1 banner pengumuman resmi (`POST`/`PUT`/`DELETE /api/laporan/:id/tindak-lanjut`), diskusi komentar kronologis permanen (`GET`/`POST /api/laporan/:id/komentar`), dukungan upvote toggle khusus Warga (`POST /api/laporan/:id/voting`), serta smoke test RBAC & validasi.
- **Dokumentasi Swagger / OpenAPI 3.0.3 & Verifikasi Route** (`8e2e0bf`, `e47b7de`, `49bc0eb`): Pembuatan spesifikasi OpenAPI 3.0.3 lengkap untuk seluruh 20 endpoint (`docs/openapi.json`), penyajian Swagger UI via CDN (`docs/swagger.js` pada `/api-docs` & `/openapi.json`), serta smoke test otomatis (`tests/swagger.test.js`) yang memverifikasi kecocokan 1:1 antara router Express dan dokumentasi OpenAPI.

---

## 5. Status Implementasi Fitur

- [x] Inisialisasi Express, Sequelize & konfigurasi lokal/Vercel
- [x] 6 Model Database & Relasi (`ON DELETE CASCADE`)
- [x] Database Seeder (4 Kategori & Akun Pak Dukuh)
- [x] Autentikasi JWT (Register, Login, Refresh Token, Profil `/me`, RBAC Middleware) & Validator Input Ketat
- [x] Dual-Driver Storage (`local` & `supabase`) + Upload Foto Multer (JPG/PNG)
- [x] API Kategori & Manajemen Laporan Masalah (Beranda, Search/Filter/Sort, Laporan Saya, Detail, Create, Edit, Delete)
- [x] API Kelola Laporan Pak Dukuh (Antrean Status, Detail Privat Pelapor, Ubah Status)
- [x] API Catatan Tindak Lanjut (1 Banner Resmi Pak Dukuh)
- [x] API Diskusi Komentar & Voting Upvote Toggle
- [x] Dokumentasi Swagger / OpenAPI (`/api-docs` & `/openapi.json`) + Smoke Test 20/20 Route
- [x] Deployment Produksi ke Vercel & Supabase (`https://0163-lapor-warga-pws.vercel.app/api-docs`)
