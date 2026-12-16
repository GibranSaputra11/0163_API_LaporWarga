require("dotenv").config();
const bcrypt = require("bcrypt");

const DEFAULT_KATEGORI = [
  "Infrastruktur & Fasilitas Umum",
  "Kebersihan & Lingkungan",
  "Keamanan & Ketertiban Sosial",
  "Bencana & Kondisi Darurat Lokal"
];

const DEFAULT_PAK_DUKUH = {
  username: "Pak Dukuh",
  email: "pakdukuh@gmail.com",
  passwordPlain: "12345678",
  no_telepon: "081234567890",
  alamat: "Balai Dusun Krajan, RT 01 / RW 01",
  peran: "PAK_DUKUH"
};

async function seedInitialData(db) {
  const { Kategori, User } = db;

  for (const namaKategori of DEFAULT_KATEGORI) {
    await Kategori.findOrCreate({
      where: { nama_kategori: namaKategori },
      defaults: { nama_kategori: namaKategori }
    });
  }

  const existingPakDukuh = await User.findOne({
    where: { email: DEFAULT_PAK_DUKUH.email }
  });

  if (!existingPakDukuh) {
    const hashedPassword = await bcrypt.hash(DEFAULT_PAK_DUKUH.passwordPlain, 10);
    await User.create({
      username: DEFAULT_PAK_DUKUH.username,
      email: DEFAULT_PAK_DUKUH.email,
      password: hashedPassword,
      no_telepon: DEFAULT_PAK_DUKUH.no_telepon,
      alamat: DEFAULT_PAK_DUKUH.alamat,
      peran: DEFAULT_PAK_DUKUH.peran
    });
  }

  console.log("Database seeder selesai (4 kategori bawaan & akun Pak Dukuh siap).");
}

if (require.main === module) {
  const db = require("../models");
  (async () => {
    try {
      await db.sequelize.authenticate();
      await db.sequelize.sync();
      await seedInitialData(db);
      process.exit(0);
    } catch (error) {
      console.error("Gagal menjalankan seeder:", error.message);
      process.exit(1);
    }
  })();
}

module.exports = {
  seedInitialData,
  DEFAULT_KATEGORI,
  DEFAULT_PAK_DUKUH
};
