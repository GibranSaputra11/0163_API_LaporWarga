const db = require("../models");
const { validateKomentar } = require("../utils/validator");

const Laporan = db.Laporan;
const Komentar = db.Komentar;
const User = db.User;

function formatKomentar(item, fallbackUser = null) {
  return {
    komentar_id: item.komentar_id,
    laporan_id: item.laporan_id,
    user_id: item.user_id,
    username: item.pengirim ? item.pengirim.username : (fallbackUser ? fallbackUser.username : "Warga"),
    peran: item.pengirim ? item.pengirim.peran : (fallbackUser ? fallbackUser.peran : "WARGA"),
    isi_komentar: item.isi_komentar,
    dibuat_pada: item.dibuat_pada
  };
}

async function getKomentarByLaporan(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    const daftarKomentar = await Komentar.findAll({
      where: { laporan_id: laporanId },
      include: [
        {
          model: User,
          as: "pengirim",
          attributes: ["user_id", "username", "peran"]
        }
      ],
      order: [["dibuat_pada", "ASC"]]
    });

    return res.status(200).json({
      message: "Berhasil mengambil daftar komentar diskusi.",
      data: daftarKomentar.map((item) => formatKomentar(item))
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil daftar komentar.",
      error: error.message
    });
  }
}

async function createKomentar(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const { isi_komentar } = req.body || {};
    const vKomentar = validateKomentar(isi_komentar);
    if (!vKomentar.valid) {
      return res.status(400).json({ message: vKomentar.message });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    const created = await Komentar.create({
      laporan_id: laporanId,
      user_id: req.user.user_id,
      isi_komentar: vKomentar.value,
      dibuat_pada: new Date()
    });

    const full = await Komentar.findByPk(created.komentar_id, {
      include: [
        {
          model: User,
          as: "pengirim",
          attributes: ["user_id", "username", "peran"]
        }
      ]
    });

    return res.status(201).json({
      message: "Komentar berhasil dikirim.",
      data: formatKomentar(full, req.user)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengirim komentar.",
      error: error.message
    });
  }
}

module.exports = {
  getKomentarByLaporan,
  createKomentar
};
