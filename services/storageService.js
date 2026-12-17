const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const LOCAL_UPLOAD_DIR = path.join(__dirname, "..", "uploads");

function getStorageDriver() {
  const configured = (process.env.STORAGE_DRIVER || "").trim().toLowerCase();
  if (configured === "supabase") return "supabase";
  if (configured === "local") return "local";
  return process.env.VERCEL ? "supabase" : "local";
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Konfigurasi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false }
  });
}

function generateSafeFilename(originalName) {
  const ext = path.extname(originalName || ".jpg").toLowerCase();
  const safeExt = [".jpg", ".jpeg", ".png"].includes(ext) ? ext : ".jpg";
  const randomId = crypto.randomBytes(8).toString("hex");
  return `laporan_${Date.now()}_${randomId}${safeExt}`;
}

async function saveFoto(file) {
  if (!file || !file.buffer) {
    throw new Error("Berkas foto bukti wajib diunggah.");
  }

  const filename = generateSafeFilename(file.originalname);
  const driver = getStorageDriver();

  if (driver === "supabase") {
    const bucket = process.env.SUPABASE_BUCKET || "laporan-foto";
    const supabase = getSupabaseClient();
    const objectPath = `laporan/${filename}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, file.buffer, {
        contentType: file.mimetype || "image/jpeg",
        upsert: false
      });

    if (error) {
      throw new Error(`Gagal mengunggah foto ke Supabase Storage: ${error.message}`);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  // Mode lokal: simpan ke folder uploads/ di server lokal
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const targetPath = path.join(LOCAL_UPLOAD_DIR, filename);
  await fs.writeFile(targetPath, file.buffer);
  return `/uploads/${filename}`;
}

async function deleteFoto(fotoUrl) {
  if (!fotoUrl || typeof fotoUrl !== "string") return;

  try {
    if (fotoUrl.startsWith("/uploads/")) {
      const filename = path.basename(fotoUrl);
      const targetPath = path.join(LOCAL_UPLOAD_DIR, filename);
      await fs.unlink(targetPath).catch(() => {});
      return;
    }

    if (fotoUrl.startsWith("http") && getStorageDriver() === "supabase") {
      const bucket = process.env.SUPABASE_BUCKET || "laporan-foto";
      const marker = `/storage/v1/object/public/${bucket}/`;
      const markerIdx = fotoUrl.indexOf(marker);
      if (markerIdx !== -1) {
        const objectPath = decodeURIComponent(fotoUrl.slice(markerIdx + marker.length));
        const supabase = getSupabaseClient();
        await supabase.storage.from(bucket).remove([objectPath]);
      }
    }
  } catch (error) {
    console.warn("Gagal menghapus berkas foto lama:", error.message);
  }
}

function resolveFotoUrl(req, fotoUrl) {
  if (!fotoUrl) return "";
  if (fotoUrl.startsWith("http://") || fotoUrl.startsWith("https://")) {
    return fotoUrl;
  }
  const host = req.get("host");
  if (!host) return fotoUrl;
  const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
  return `${protocol}://${host}${fotoUrl.startsWith("/") ? "" : "/"}${fotoUrl}`;
}

module.exports = {
  getStorageDriver,
  saveFoto,
  deleteFoto,
  resolveFotoUrl
};
