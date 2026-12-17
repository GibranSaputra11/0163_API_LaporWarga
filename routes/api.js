const express = require("express");
const router = express.Router();
const authRoutes = require("./authRoutes");
const kategoriRoutes = require("./kategoriRoutes");
const laporanRoutes = require("./laporanRoutes");

router.use("/auth", authRoutes);
router.use("/kategori", kategoriRoutes);
router.use("/laporan", laporanRoutes);

module.exports = router;
