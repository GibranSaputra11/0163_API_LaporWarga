const express = require("express");
const router = express.Router();
const laporanController = require("../controller/laporanController");
const kelolaController = require("../controller/kelolaController");
const tindakLanjutController = require("../controller/tindakLanjutController");
const komentarController = require("../controller/komentarController");
const votingController = require("../controller/votingController");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/roleMiddleware");
const { uploadFotoSingle } = require("../middleware/uploadMiddleware");

router.get("/", authMiddleware, laporanController.getAllLaporan);
router.get("/saya", authMiddleware, requireRole("WARGA"), laporanController.getLaporanSaya);
router.get("/kelola", authMiddleware, requireRole("PAK_DUKUH"), kelolaController.getAntreanKelola);
router.get("/kelola/:id", authMiddleware, requireRole("PAK_DUKUH"), kelolaController.getDetailKelola);
router.get("/:id", authMiddleware, laporanController.getDetailLaporan);

router.patch(
  "/:id/status",
  authMiddleware,
  requireRole("PAK_DUKUH"),
  kelolaController.updateStatusLaporan
);

router.post(
  "/:id/tindak-lanjut",
  authMiddleware,
  requireRole("PAK_DUKUH"),
  tindakLanjutController.createTindakLanjut
);

router.put(
  "/:id/tindak-lanjut",
  authMiddleware,
  requireRole("PAK_DUKUH"),
  tindakLanjutController.updateTindakLanjut
);

router.delete(
  "/:id/tindak-lanjut",
  authMiddleware,
  requireRole("PAK_DUKUH"),
  tindakLanjutController.deleteTindakLanjut
);

router.get("/:id/komentar", authMiddleware, komentarController.getKomentarByLaporan);
router.post("/:id/komentar", authMiddleware, komentarController.createKomentar);

router.post(
  "/:id/voting",
  authMiddleware,
  requireRole("WARGA"),
  votingController.toggleVoting
);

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
