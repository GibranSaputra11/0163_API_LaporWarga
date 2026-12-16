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
   - Health check: `http://localhost:3000/`
   - Android Emulator: `http://10.0.2.2:3000/api/`

### B. Mode Deployment (Vercel + Supabase — PWS)
Atur Environment Variables pada dashboard Vercel:
- `NODE_ENV=production`
- `POSTGRES_URL=<connection-string-supabase>`
- `JWT_SECRET=<secret-access>`
- `JWT_REFRESH_SECRET=<secret-refresh>`
- `STORAGE_DRIVER=supabase`
- `SUPABASE_URL=<url-project-supabase>`
- `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
- `SUPABASE_BUCKET=laporan-foto`

---

## 4. Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan proyek backend **LaporWarga** berdasarkan riwayat git commit:

### Minggu 1 (16 Desember 2026 – 22 Desember 2026)

- **Inisialisasi & Konfigurasi Lingkungan** (`f5c9ce2`, `59d096e`, `be119ed`): Initial setup Express.js + Sequelize, konfigurasi dual-environment PostgreSQL lokal (`development`) & Supabase (`production`), `.env.example`, `vercel.json`, dan entry point server kompatibel lokal & Vercel.
- **Pemodelan Basis Data & Seeder** (`e05432d`, `171bf2b`, `71280eb`, `2e6ba0b`): Implementasi 6 model Sequelize (`user`, `kategori`, `laporan`, `tindak_lanjut`, `komentar`, `voting`) lengkap dengan relasi dan `ON DELETE CASCADE` sesuai Kamus Data SRS, serta seeder 4 kategori bawaan & akun `PAK_DUKUH`.
- **Sistem Autentikasi, JWT & RBAC** (`86029ca`, `5d02c43`, `2c055c4`): Implementasi middleware verifikasi JWT (`authMiddleware`), middleware otorisasi peran (`roleMiddleware`), endpoint `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/me`, serta smoke test otomatis (`npm test`).

---

## 5. Status Implementasi Fitur

- [x] Inisialisasi Express, Sequelize & konfigurasi lokal/Vercel
- [x] 6 Model Database & Relasi (`ON DELETE CASCADE`)
- [x] Database Seeder (4 Kategori & Akun Pak Dukuh)
- [x] Autentikasi JWT (Register, Login, Refresh Token, Profil `/me`, RBAC Middleware)
- [ ] Dual-Driver Storage (`local` & `supabase`) + Upload Foto Multer
- [ ] API Kategori & Manajemen Laporan Masalah (CRUDS, Beranda, Laporan Saya, Kelola, Ubah Status)
- [ ] API Catatan Tindak Lanjut (1 Banner Resmi Pak Dukuh)
- [ ] API Diskusi Komentar & Voting Upvote Toggle
- [ ] Dokumentasi Swagger / OpenAPI (`/api-docs`) & Deployment Vercel + Supabase
