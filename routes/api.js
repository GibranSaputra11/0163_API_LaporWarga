const express = require("express");
const router = express.Router();
const authRoutes = require("./authRoutes");
const kategoriRoutes = require("./kategoriRoutes");

router.use("/auth", authRoutes);
router.use("/kategori", kategoriRoutes);

module.exports = router;
