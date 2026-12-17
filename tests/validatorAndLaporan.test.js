const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

const {
  validateUsername,
  validateNoTelepon,
  validateAlamat,
  validateJudul,
  validateDeskripsi,
  validateKomentar
} = require("../utils/validator");

process.env.NODE_ENV = "development";
process.env.DB_DIALECT = "postgres";
process.env.DB_USER = "postgres";
process.env.DB_DATABASE = "laporwarga_test";
process.env.JWT_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";

const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {}
};

const app = require("../index");

test("Unit test validasi input ketat (nomor HP Indonesia, simbol terlarang, minimal 2 kata)", () => {
  // Username
  assert.equal(validateUsername("Budi Santoso").valid, true);
  assert.equal(validateUsername("Budi@#$").valid, false);
  assert.equal(validateUsername("12345").valid, false);

  // Nomor telepon Indonesia
  assert.equal(validateNoTelepon("081234567890").valid, true);
  assert.equal(validateNoTelepon("6281234567890").valid, true);
  assert.equal(validateNoTelepon("1234567890").valid, false);
  assert.equal(validateNoTelepon("08123").valid, false);

  // Alamat
  assert.equal(validateAlamat("Dusun Krajan, RT 02 / RW 01").valid, true);
  assert.equal(validateAlamat("RT <script>").valid, false);

  // Judul minimal 2 kata & tanpa simbol aneh
  assert.equal(validateJudul("Lampu jalan mati di pertigaan").valid, true);
  assert.equal(validateJudul("Rusak").valid, false);
  assert.equal(validateJudul("Jalan rusak @#$!").valid, false);

  // Deskripsi minimal 2 kata & tanpa simbol terlarang
  assert.equal(validateDeskripsi("Saluran air tersumbat sampah sejak kemarin sore.").valid, true);
  assert.equal(validateDeskripsi("Tersumbat").valid, false);
  assert.equal(validateDeskripsi("Ada <script>alert(1)</script> di sini").valid, false);

  // Komentar chat lebih fleksibel tapi tolak tag HTML
  assert.equal(validateKomentar("Siap pak, besok pagi kita kerja bakti!").valid, true);
  assert.equal(validateKomentar("   ").valid, false);
  assert.equal(validateKomentar("<script>bad()</script>").valid, false);
});

test("Smoke test proteksi JWT dan RBAC pada endpoint Kategori dan Laporan", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // Kategori tanpa token -> 401
    const katRes = await fetch(`${base}/api/kategori`);
    assert.equal(katRes.status, 401);

    // Laporan tanpa token -> 401
    const lapRes = await fetch(`${base}/api/laporan`);
    assert.equal(lapRes.status, 401);

    // Pak Dukuh mencoba akses /api/laporan/saya (khusus WARGA) -> 403
    const tokenDukuh = jwt.sign(
      { user_id: 1, username: "Pak Dukuh", email: "pakdukuh@gmail.com", peran: "PAK_DUKUH" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    const sayaAsDukuh = await fetch(`${base}/api/laporan/saya`, {
      headers: { Authorization: `Bearer ${tokenDukuh}` }
    });
    assert.equal(sayaAsDukuh.status, 403);

    // Warga kirim POST /api/laporan dengan judul simbol aneh -> 400
    const tokenWarga = jwt.sign(
      { user_id: 2, username: "Budi Santoso", email: "budi@gmail.com", peran: "WARGA" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    const form = new FormData();
    form.append("judul", "Rusak");
    form.append("kategori_id", "1");
    form.append("patokan_lokasi", "RT 02 Krajan");
    form.append("deskripsi", "Deskripsi singkat sekali");

    const createBadJudul = await fetch(`${base}/api/laporan`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenWarga}` },
      body: form
    });
    assert.equal(createBadJudul.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
