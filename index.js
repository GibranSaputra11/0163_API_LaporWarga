require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDatabase = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sajikan file upload lokal saat berjalan pada mode local storage
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Dokumentasi Swagger UI dapat diakses tanpa login dan tanpa koneksi database
app.use(require("./docs/swagger"));

app.get("/", (req, res) => {
  res.status(200).json({
    message: "LaporWarga REST API aktif.",
    version: "1.0.0",
    docs: "/api-docs"
  });
});

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    databasePromise = null;

    return res.status(500).json({
      message: "Database initialization failed."
    });
  }
});

app.use("/api", require("./routes/api"));

// Global error handler agar server tidak crash pada error tak terduga
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  return res.status(err.status || 500).json({
    message: err.message || "Terjadi kesalahan pada server."
  });
});

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server LaporWarga berjalan di http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
  });
}

module.exports = app;
