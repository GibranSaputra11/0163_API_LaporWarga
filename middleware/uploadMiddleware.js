const multer = require("multer");
const path = require("path");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const mimeValid = ALLOWED_MIME_TYPES.includes(file.mimetype);
  const extValid = ALLOWED_EXTENSIONS.includes(ext);

  if (!mimeValid || !extValid) {
    const err = new Error("Format foto tidak valid. Hanya berkas JPG atau PNG yang diperbolehkan.");
    err.status = 400;
    return cb(err, false);
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1
  }
});

function uploadFotoSingle(req, res, next) {
  const handler = upload.single("foto");
  handler(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Ukuran foto terlalu besar. Maksimal 5 MB."
        });
      }
      return res.status(400).json({
        message: `Gagal memproses unggahan foto: ${err.message}`
      });
    }

    return res.status(err.status || 400).json({
      message: err.message || "Berkas foto tidak valid."
    });
  });
}

module.exports = {
  uploadFotoSingle,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES
};
