const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ID_REGEX = /^(08|628)\d{8,13}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9 .']+$/;
const HAS_LETTER_REGEX = /[a-zA-Z]/;
const ALAMAT_REGEX = /^[a-zA-Z0-9 ,./-]+$/;
const JUDUL_REGEX = /^[a-zA-Z0-9 ,./()-]+$/;
const LOKASI_REGEX = /^[a-zA-Z0-9 ,./()-]+$/;
const DESKRIPSI_REGEX = /^[a-zA-Z0-9\s.,!?\/():;'"-]+$/;
const FORBIDDEN_CHAT_REGEX = /[<>]|[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;

const VALID_STATUS_LAPORAN = ["MENUNGGU", "DIPROSES", "SELESAI", "DITOLAK"];

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function countWords(text) {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => HAS_LETTER_REGEX.test(word)).length;
}

function validateUsername(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Username wajib diisi." };
  if (value.length < 3 || value.length > 30) {
    return { valid: false, message: "Username harus terdiri dari 3 hingga 30 karakter." };
  }
  if (!USERNAME_REGEX.test(value) || !HAS_LETTER_REGEX.test(value)) {
    return {
      valid: false,
      message: "Username hanya boleh berisi huruf, angka, spasi, titik, atau petik tunggal."
    };
  }
  return { valid: true, value };
}

function validateEmail(raw) {
  const value = cleanText(raw).toLowerCase();
  if (!value) return { valid: false, message: "Email wajib diisi." };
  if (value.length > 255 || !EMAIL_REGEX.test(value)) {
    return { valid: false, message: "Format email tidak valid." };
  }
  return { valid: true, value };
}

function validateNoTelepon(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Nomor telepon wajib diisi." };
  if (!/^\d+$/.test(value)) {
    return { valid: false, message: "Nomor telepon hanya boleh berisi angka." };
  }
  if (value.length < 10 || value.length > 15) {
    return { valid: false, message: "Nomor telepon harus terdiri dari 10 hingga 15 digit." };
  }
  if (!PHONE_ID_REGEX.test(value)) {
    return { valid: false, message: "Nomor telepon Indonesia harus diawali 08 atau 628." };
  }
  return { valid: true, value };
}

function validateAlamat(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Alamat tempat tinggal wajib diisi." };
  if (value.length < 5 || value.length > 100) {
    return { valid: false, message: "Alamat harus terdiri dari 5 hingga 100 karakter." };
  }
  if (!ALAMAT_REGEX.test(value) || !HAS_LETTER_REGEX.test(value)) {
    return {
      valid: false,
      message: "Alamat mengandung simbol yang tidak diizinkan."
    };
  }
  return { valid: true, value };
}

function validatePassword(raw) {
  const value = typeof raw === "string" ? raw : "";
  if (!value || !value.trim()) {
    return { valid: false, message: "Kata sandi wajib diisi." };
  }
  if (value.length < 8) {
    return { valid: false, message: "Kata sandi minimal 8 karakter." };
  }
  if (value.length > 64) {
    return { valid: false, message: "Kata sandi maksimal 64 karakter." };
  }
  return { valid: true, value };
}

function validateJudul(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Judul laporan wajib diisi." };
  if (value.length < 5 || value.length > 100) {
    return { valid: false, message: "Judul laporan harus terdiri dari 5 hingga 100 karakter." };
  }
  if (!JUDUL_REGEX.test(value) || !HAS_LETTER_REGEX.test(value)) {
    return {
      valid: false,
      message: "Judul laporan tidak boleh mengandung simbol aneh."
    };
  }
  if (countWords(value) < 2) {
    return { valid: false, message: "Judul laporan minimal terdiri dari 2 kata yang jelas." };
  }
  return { valid: true, value };
}

function validatePatokanLokasi(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Patokan lokasi wajib diisi." };
  if (value.length < 5 || value.length > 100) {
    return { valid: false, message: "Patokan lokasi harus terdiri dari 5 hingga 100 karakter." };
  }
  if (!LOKASI_REGEX.test(value) || !HAS_LETTER_REGEX.test(value)) {
    return {
      valid: false,
      message: "Patokan lokasi mengandung simbol yang tidak diizinkan."
    };
  }
  return { valid: true, value };
}

function validateDeskripsi(raw, label = "Deskripsi masalah") {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: `${label} wajib diisi.` };
  if (value.length < 5 || value.length > 300) {
    return { valid: false, message: `${label} harus terdiri dari 5 hingga 300 karakter.` };
  }
  if (!DESKRIPSI_REGEX.test(value) || !HAS_LETTER_REGEX.test(value)) {
    return {
      valid: false,
      message: `${label} mengandung simbol yang tidak diperbolehkan.`
    };
  }
  if (countWords(value) < 2) {
    return { valid: false, message: `${label} minimal terdiri dari 2 kata.` };
  }
  return { valid: true, value };
}

function validateKomentar(raw) {
  const value = cleanText(raw);
  if (!value) return { valid: false, message: "Komentar tidak boleh kosong." };
  if (value.length > 300) {
    return { valid: false, message: "Komentar maksimal 300 karakter." };
  }
  if (FORBIDDEN_CHAT_REGEX.test(value)) {
    return { valid: false, message: "Komentar mengandung karakter yang tidak diperbolehkan." };
  }
  return { valid: true, value };
}

function validateStatusLaporan(raw) {
  const value = cleanText(raw).toUpperCase();
  if (!VALID_STATUS_LAPORAN.includes(value)) {
    return {
      valid: false,
      message: `Status tidak valid. Pilihan: ${VALID_STATUS_LAPORAN.join(", ")}.`
    };
  }
  return { valid: true, value };
}

module.exports = {
  VALID_STATUS_LAPORAN,
  validateUsername,
  validateEmail,
  validateNoTelepon,
  validateAlamat,
  validatePassword,
  validateJudul,
  validatePatokanLokasi,
  validateDeskripsi,
  validateKomentar,
  validateStatusLaporan
};
