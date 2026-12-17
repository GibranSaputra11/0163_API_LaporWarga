const express = require("express");
const router = express.Router();
const laporanController = require("../controller/laporanController");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");
const { uploadFotoSingle } = require("../middleware/uploadMiddleware");

router.get("/", authMiddleware, laporanController.getAllLaporan);
router.get("/saya", authMiddleware, requireRole("WARGA"), laporanController.getLaporanSaya);
router.get("/:id", authMiddleware, laporanController.getDetailLaporan);

router.post(
  "/",
  authMiddleware,
  requireRole("WARGA"),
  uploadFotoSingle,
  laporanController.createLaporan
);

router.put(
  "/:id",
  authMiddleware,
  requireRole("WARGA"),
  uploadFotoSingle,
  laporanController.updateLaporan
);

router.delete(
  "/:id",
  authMiddleware,
  requireRole("WARGA", "PAK_DUKUH"),
  laporanController.deleteLaporan
);

module.exports = router;
