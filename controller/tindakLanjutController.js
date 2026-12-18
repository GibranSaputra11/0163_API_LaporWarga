const db = require("../models");
const { validateDeskripsi } = require("../utils/validator");

const Laporan = db.Laporan;
const TindakLanjut = db.TindakLanjut;
const User = db.User;

function formatTindakLanjut(record, penulisUsername = "Pak Dukuh") {
  return {
    tindak_lanjut_id: record.tindak_lanjut_id,
    laporan_id: record.laporan_id,
    user_id: record.user_id,
    penulis_username: record.penulis ? record.penulis.username : penulisUsername,
    isi_catatan: record.isi_catatan,
    dibuat_pada: record.dibuat_pada,
    diperbarui_pada: record.diperbarui_pada
  };
}

async function createTindakLanjut(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const { isi_catatan } = req.body || {};
    const vCatatan = validateDeskripsi(isi_catatan, "Catatan tindak lanjut");
    if (!vCatatan.valid) {
      return res.status(400).json({ message: vCatatan.message });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    const existing = await TindakLanjut.findOne({ where: { laporan_id: laporanId } });
    if (existing) {
      return res.status(409).json({
        message: "Laporan ini sudah memiliki banner catatan tindak lanjut. Gunakan edit untuk memperbarui."
      });
    }

    const now = new Date();
    const created = await TindakLanjut.create({
      laporan_id: laporanId,
      user_id: req.user.user_id,
      isi_catatan: vCatatan.value,
      dibuat_pada: now,
      diperbarui_pada: now
    });

    const full = await TindakLanjut.findByPk(created.tindak_lanjut_id, {
      include: [{ model: User, as: "penulis", attributes: ["user_id", "username"] }]
    });

    return res.status(201).json({
      message: "Pengumuman catatan tindak lanjut berhasil diterbitkan.",
      data: formatTindakLanjut(full, req.user.username)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat menerbitkan catatan tindak lanjut.",
      error: error.message
    });
  }
}

async function updateTindakLanjut(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const { isi_catatan } = req.body || {};
    const vCatatan = validateDeskripsi(isi_catatan, "Catatan tindak lanjut");
    if (!vCatatan.valid) {
      return res.status(400).json({ message: vCatatan.message });
    }

    const catatan = await TindakLanjut.findOne({
      where: { laporan_id: laporanId },
      include: [{ model: User, as: "penulis", attributes: ["user_id", "username"] }]
    });

    if (!catatan) {
      return res.status(404).json({
        message: "Banner catatan tindak lanjut belum tersedia untuk laporan ini."
      });
    }

    await catatan.update({
      isi_catatan: vCatatan.value,
      diperbarui_pada: new Date()
    });

    return res.status(200).json({
      message: "Perubahan catatan tindak lanjut berhasil disimpan.",
      data: formatTindakLanjut(catatan, req.user.username)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat memperbarui catatan tindak lanjut.",
      error: error.message
    });
  }
}

async function deleteTindakLanjut(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const catatan = await TindakLanjut.findOne({ where: { laporan_id: laporanId } });
    if (!catatan) {
      return res.status(404).json({
        message: "Banner catatan tindak lanjut tidak ditemukan."
      });
    }

    await catatan.destroy();

    return res.status(200).json({
      message: "Banner catatan tindak lanjut berhasil dihapus."
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat menghapus catatan tindak lanjut.",
      error: error.message
    });
  }
}

module.exports = {
  createTindakLanjut,
  updateTindakLanjut,
  deleteTindakLanjut
};
