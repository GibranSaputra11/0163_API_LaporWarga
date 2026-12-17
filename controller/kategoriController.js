const db = require("../models");

const Kategori = db.Kategori;

async function getAllKategori(req, res) {
  try {
    const daftarKategori = await Kategori.findAll({
      order: [["kategori_id", "ASC"]]
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar kategori masalah.",
      data: daftarKategori
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil daftar kategori.",
      error: error.message
    });
  }
}

module.exports = {
  getAllKategori
};
