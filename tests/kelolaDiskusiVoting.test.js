const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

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

test("Smoke test RBAC dan validasi input untuk Kelola, Tindak Lanjut, Komentar, dan Voting", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;
    const tokenWarga = jwt.sign(
      { user_id: 2, username: "Budi Santoso", email: "budi@gmail.com", peran: "WARGA" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    const tokenDukuh = jwt.sign(
      { user_id: 1, username: "Pak Dukuh", email: "pakdukuh@gmail.com", peran: "PAK_DUKUH" },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    // 1. Warga dilarang akses /api/laporan/kelola -> 403
    const kelolaByWarga = await fetch(`${base}/api/laporan/kelola`, {
      headers: { Authorization: `Bearer ${tokenWarga}` }
    });
    assert.equal(kelolaByWarga.status, 403);

    // 2. Warga dilarang ubah status laporan -> 403
    const statusByWarga = await fetch(`${base}/api/laporan/1/status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenWarga}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status: "DIPROSES" })
    });
    assert.equal(statusByWarga.status, 403);

    // 3. Warga dilarang menerbitkan catatan tindak lanjut -> 403
    const tljByWarga = await fetch(`${base}/api/laporan/1/tindak-lanjut`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenWarga}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ isi_catatan: "Akan diperbaiki besok pagi." })
    });
    assert.equal(tljByWarga.status, 403);

    // 4. Pak Dukuh dilarang memberikan upvote -> 403
    const voteByDukuh = await fetch(`${base}/api/laporan/1/voting`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenDukuh}` }
    });
    assert.equal(voteByDukuh.status, 403);

    // 5. Pak Dukuh kirim status tidak valid -> 400
    const badStatus = await fetch(`${base}/api/laporan/1/status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${tokenDukuh}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ status: "TIDAK_VALID" })
    });
    assert.equal(badStatus.status, 400);

    // 6. Pak Dukuh kirim catatan tindak lanjut 1 kata / simbol terlarang -> 400
    const badCatatan = await fetch(`${base}/api/laporan/1/tindak-lanjut`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenDukuh}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ isi_catatan: "Oke" })
    });
    assert.equal(badCatatan.status, 400);

    // 7. Komentar kosong atau mengandung tag HTML -> 400
    const badKomentar = await fetch(`${base}/api/laporan/1/komentar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenWarga}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ isi_komentar: "   " })
    });
    assert.equal(badKomentar.status, 400);

    const xssKomentar = await fetch(`${base}/api/laporan/1/komentar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenDukuh}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ isi_komentar: "<script>alert(1)</script>" })
    });
    assert.equal(xssKomentar.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
