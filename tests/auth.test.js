const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

process.env.NODE_ENV = "development";
process.env.DB_DIALECT = "postgres";
process.env.DB_USER = "postgres";
process.env.DB_DATABASE = "laporwarga_test";
process.env.JWT_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";

// Mock inisialisasi database agar smoke test tidak bergantung pada PostgreSQL aktif
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {}
};

const app = require("../index");
const requireRole = require("../middleware/roleMiddleware");

test("Smoke test endpoint root, validasi Auth, dan proteksi middleware JWT", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // 1. Health check root
    const rootRes = await fetch(`${base}/`);
    assert.equal(rootRes.status, 200);
    const rootBody = await rootRes.json();
    assert.match(rootBody.message, /LaporWarga/i);

    // 2. Validasi register input kosong -> 400
    const regEmpty = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    assert.equal(regEmpty.status, 400);

    // 3. Validasi register nomor telepon tidak valid -> 400
    const regBadPhone = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Budi Santoso",
        email: "budi@example.com",
        no_telepon: "abc123",
        alamat: "RT 02 Dusun Krajan",
        password: "password123"
      })
    });
    assert.equal(regBadPhone.status, 400);

    // 4. Validasi login kosong -> 400
    const loginEmpty = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    assert.equal(loginEmpty.status, 400);

    // 5. Endpoint terproteksi /api/auth/me tanpa token -> 401
    const meNoToken = await fetch(`${base}/api/auth/me`);
    assert.equal(meNoToken.status, 401);

    // 6. Refresh token tidak valid -> 401
    const badRefresh = await fetch(`${base}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: "token-palsu" })
    });
    assert.equal(badRefresh.status, 401);

    // 7. Refresh token dengan access token (bukan type refresh) -> 401
    const fakeAccess = jwt.sign({ user_id: 1, peran: "WARGA" }, process.env.JWT_REFRESH_SECRET);
    const wrongTypeRefresh = await fetch(`${base}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: fakeAccess })
    });
    assert.equal(wrongTypeRefresh.status, 401);

    // 8. Middleware RBAC menolak peran yang tidak diizinkan -> 403
    let statusCode = 200;
    let payload = null;
    let nextCalled = false;
    const middleware = requireRole("PAK_DUKUH");
    middleware(
      { user: { user_id: 1, peran: "WARGA" } },
      {
        status(code) {
          statusCode = code;
          return this;
        },
        json(data) {
          payload = data;
          return this;
        }
      },
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);
    assert.match(payload.message, /ditolak/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
