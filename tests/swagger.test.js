const assert = require("node:assert/strict");
const test = require("node:test");

process.env.NODE_ENV = "development";
process.env.DB_DIALECT = "postgres";
process.env.DB_USER = "postgres";
process.env.DB_DATABASE = "laporwarga_test";
process.env.JWT_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";

let databaseCalls = 0;
const dbPath = require.resolve("../config/db");
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {
    databaseCalls++;
  }
};

const app = require("../index");
const authRoutes = require("../routes/authRoutes");
const kategoriRoutes = require("../routes/kategoriRoutes");
const laporanRoutes = require("../routes/laporanRoutes");

function collectOperations(prefix, router) {
  return router.stack
    .filter((layer) => layer.route)
    .flatMap((layer) => {
      const subPath = layer.route.path === "/" ? "" : layer.route.path;
      const fullPath = `${prefix}${subPath}`.replace(/:(\w+)/g, "{$1}");
      return Object.keys(layer.route.methods).map((m) => `${m.toLowerCase()} ${fullPath}`);
    });
}

test("Smoke test Swagger UI, OpenAPI 3.0.3, referensi schema, dan kecocokan seluruh 20 route", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // 1. /api-docs dan /openapi.json harus HTTP 200 tanpa menyentuh database
    const docsRes = await fetch(`${base}/api-docs`);
    assert.equal(docsRes.status, 200);
    assert.match(await docsRes.text(), /SwaggerUIBundle/);

    const specRes = await fetch(`${base}/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();

    assert.equal(spec.openapi, "3.0.3");
    assert.equal(spec.servers[0].url, "/api");
    assert.equal(databaseCalls, 0);

    // 2. Pastikan seluruh 20 operasi di router Express cocok 1:1 dengan docs/openapi.json
    const actualOps = [
      ...collectOperations("/auth", authRoutes),
      ...collectOperations("/kategori", kategoriRoutes),
      ...collectOperations("/laporan", laporanRoutes)
    ].sort();

    const documentedOps = Object.entries(spec.paths)
      .flatMap(([path, ops]) => Object.keys(ops).map((method) => `${method.toLowerCase()} ${path}`))
      .sort();

    assert.deepEqual(documentedOps, actualOps);
    assert.equal(documentedOps.length, 20);

    // 3. Pastikan semua $ref schema valid
    const verifyRefs = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.$ref) {
        const schemaName = node.$ref.split("/").pop();
        assert.ok(spec.components.schemas[schemaName], `Schema tidak ditemukan: ${node.$ref}`);
      }
      for (const child of Object.values(node)) {
        verifyRefs(child);
      }
    };
    verifyRefs(spec);

    // 4. Pastikan endpoint publik vs terproteksi punya security yang benar
    const publicPaths = ["/auth/register", "/auth/login", "/auth/refresh"];
    for (const [path, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        assert.deepEqual(
          op.security,
          publicPaths.includes(path) ? [] : [{ bearerAuth: [] }]
        );
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
