const express = require("express");
const router = express.Router();
const kategoriController = require("../controller/kategoriController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, kategoriController.getAllKategori);

module.exports = router;
