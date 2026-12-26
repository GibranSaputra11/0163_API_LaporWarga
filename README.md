# LaporWarga — Backend REST API

Layanan backend REST API untuk aplikasi **LaporWarga (Sistem Pelaporan dan Pemantauan Masalah Lingkungan Dusun)** yang disusun 100% selaras dengan dokumen spesifikasi **`SRS-LAPORWARGA-v2.0`** untuk proyek akhir mata kuliah Pengembangan Web Service (PWS) dan Pengembangan Aplikasi Mobile (PAM) — Program Studi Teknologi Informasi, Universitas Muhammadiyah Yogyakarta.

---

## 1. Tech Stack & Arsitektur

- **Runtime & Framework:** Node.js + Express.js (`Routes → Middleware → Controller → Model / Services`)
- **Database & ORM:** PostgreSQL + Sequelize ORM (mendukung **PostgreSQL lokal** dan **Supabase Cloud Database**)
- **Keamanan:** `bcrypt` password hashing, JWT Access Token + Refresh Token, serta Role-Based Access Control (`WARGA` & `PAK_DUKUH`)
- **Upload File:** `multer` (*memory storage*, validasi JPG/PNG maks. 5 MB) + dual-driver storage (`local` untuk pengujian lokal PAM, `supabase` untuk deployment Vercel PWS)
- **Dokumentasi API:** OpenAPI 3.0.3 / Swagger UI (`/api-docs` & `/openapi.json`)
- **Deployment Produksi:** Vercel Serverless (`https://0163-lapor-warga-pws.vercel.app/api-docs`)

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
3. Jalankan seeder (opsional, juga otomatis berjalan saat request API pertama) dan nyalakan server:
   ```bash
   npm run seed
   npm run dev
   ```
4. Akses lokal:
   - Swagger UI: `http://localhost:3000/api-docs`
   - Spesifikasi OpenAPI JSON: `http://localhost:3000/openapi.json`
   - Android Emulator: `http://10.0.2.2:3000/api/`

### B. Pengujian Melalui Swagger UI
1. Buka `/api-docs` (lokal maupun Vercel: `https://0163-lapor-warga-pws.vercel.app/api-docs`).
2. Jalankan `POST /api/auth/login` menggunakan akun seeder Pak Dukuh (`pakdukuh@gmail.com` / `12345678`) atau daftar akun Warga baru melalui `POST /api/auth/register`.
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
   - `SUPABASE_URL=https://<project-ref>.supabase.co` *(tanpa `/rest/v1/`)*
   - `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
   - `SUPABASE_BUCKET=laporan-foto`
4. Setelah deploy selesai, layanan online dapat diakses di:
   - **Base URL:** `https://0163-lapor-warga-pws.vercel.app`
   - **Swagger UI Online:** `https://0163-lapor-warga-pws.vercel.app/api-docs`
   - **OpenAPI JSON:** `https://0163-lapor-warga-pws.vercel.app/openapi.json`

---

## 4. Status Implementasi Fitur (Checklist SRS v2.0 & PWS)

- [x] Inisialisasi Express, Sequelize & konfigurasi dual-environment (PostgreSQL lokal & Supabase Cloud)
- [x] 6 Model Relasional PostgreSQL (`user`, `kategori`, `laporan`, `tindak_lanjut`, `komentar`, `voting`) dengan `ON DELETE CASCADE` & keunikan `voting(user_id, laporan_id)`
- [x] Database Seeder otomatis (4 Kategori bawaan & akun `PAK_DUKUH`)
- [x] Autentikasi JWT (Register Warga, Login satu pintu, Refresh Token, Profil `/me`, `bcrypt`, RBAC Middleware) & Validator Input Ketat
- [x] Dual-Driver File Storage (`local` & `supabase`) + Upload Foto Multer (`JPG`/`PNG`, maks. 5 MB)
- [x] API Kategori & Manajemen Laporan Warga (Beranda search/filter/sort, Laporan Saya + ringkasan 4 status, Detail, Create, Edit & Hapus khusus `MENUNGGU`)
- [x] API Kelola Pak Dukuh (Antrean berbasis status, identitas privat pelapor, Ubah Status, Hapus laporan spam)
- [x] API Catatan Tindak Lanjut (Maks. 1 banner resmi per laporan: Create, Update, Delete)
- [x] API Diskusi Komentar kronologis permanen & Voting Upvote Toggle khusus Warga
- [x] Dokumentasi Swagger / OpenAPI 3.0.3 (`/api-docs` & `/openapi.json`) + Smoke Test otomatis 20/20 Route (`npm test` 5/5 PASS)
- [x] Deployment Produksi ke Vercel + Supabase & Verifikasi Live Upload Foto ke Bucket `laporan-foto`

---

## 5. Progress Pengerjaan Harian (Berdasarkan Riwayat Git Commit)

Berikut adalah linimasa pengerjaan proyek backend **LaporWarga** yang direkonstruksi secara kronologis dari riwayat git commit:

### Minggu 1 (16 Desember 2026 – 20 Desember 2026)

- **Hari 1 — 16 Des 2026 | Pondasi Server, 6 Model Database, Seeder & Autentikasi JWT** (`f5c9ce2`, `59d096e`, `e05432d`, `171bf2b`, `71280eb`, `2e6ba0b`, `86029ca`, `5d02c43`, `be119ed`, `2c055c4`, `3f70de4`): Inisialisasi Express + Sequelize, konfigurasi dual-environment PostgreSQL lokal & Supabase, pemodelan 6 tabel relasional dengan `ON DELETE CASCADE`, database seeder 4 kategori + akun Pak Dukuh, middleware JWT & RBAC, endpoint `register`/`login`/`refresh`/`me`, entry point kompatibel lokal & Vercel, serta smoke test Auth.
- **Hari 2 — 17 Des 2026 | Validator Ketat, Dual-Driver Storage & API Laporan Warga** (`6b67c7d`, `b0da2a4`, `0754284`, `604157f`, `86aed7c`, `10b878b`, `e65cec2`, `7d70139`, `cb9a849`, `41b50de`): Pembuatan `utils/validator.js` terpusat, middleware Multer (JPG/PNG maks. 5 MB), `services/storageService.js` (`local` & `supabase`), API Kategori, API Beranda (search/filter/sort), Laporan Saya, Detail publik, Create/Edit/Delete laporan, serta pengujian validasi & proteksi RBAC.
- **Hari 3 — 18 Des 2026 | API Kelola Pak Dukuh, Banner Tindak Lanjut, Diskusi & Voting** (`bf9f62b`, `3dadf9f`, `11f90b9`, `51e1611`, `7f60a35`, `77d54d7`, `80f51d8`, `9e1df65`): Implementasi antrean kelola berbasis status & kontak privat pelapor (`kelolaController.js`), pembaruan status, pengelolaan maks. 1 banner pengumuman resmi (`tindakLanjutController.js`), diskusi komentar kronologis (`komentarController.js`), dukungan upvote toggle khusus Warga (`votingController.js`), dan smoke test RBAC.
- **Hari 4 — 19 Des 2026 | Dokumentasi OpenAPI 3.0.3, Swagger UI & Verifikasi 20 Route** (`645b108`, `8e2e0bf`, `e47b7de`, `49bc0eb`, `5460b7e`): Perapian `.gitignore`, penyusunan spesifikasi OpenAPI 3.0.3 untuk seluruh 20 endpoint (`docs/openapi.json`), integrasi Swagger UI CDN (`docs/swagger.js`), serta pengujian otomatis kecocokan 1:1 router Express vs OpenAPI (`tests/swagger.test.js`).
- **Hari 5 — 20 Des 2026 | Deployment Produksi Vercel & Supabase** (`b936f23`): Deployment layanan ke Vercel, verifikasi koneksi database Supabase & seeder produksi, serta pembaruan tautan akses online pada dokumentasi.

### Minggu 2 (26 Desember 2026 — Verifikasi Live & Finalisasi)

- **Hari 6 — 26 Des 2026 | Uji End-to-End Swagger Produksi & Supabase Storage**: Verifikasi live Register, Login, Bearer Authorization, dan unggah foto multipart `POST /api/laporan` (`201 Created`) langsung ke bucket publik `laporan-foto` di Supabase Storage, serta penyelarasan dokumentasi harian pada `README.md`.
