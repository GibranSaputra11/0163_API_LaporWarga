const db = require("../models");
const { resolveFotoUrl } = require("../services/storageService");
const { validateStatusLaporan } = require("../utils/validator");

const Laporan = db.Laporan;
const Kategori = db.Kategori;
const User = db.User;
const TindakLanjut = db.TindakLanjut;
const Voting = db.Voting;

function formatLaporanKelola(req, laporan) {
  const plain = laporan.toJSON ? laporan.toJSON() : laporan;
  const votes = Array.isArray(plain.voting) ? plain.voting : [];

  return {
    laporan_id: plain.laporan_id,
    user_id: plain.user_id,
    kategori_id: plain.kategori_id,
    nama_kategori: plain.kategori ? plain.kategori.nama_kategori : "",
    judul: plain.judul,
    patokan_lokasi: plain.patokan_lokasi,
    deskripsi: plain.deskripsi,
    foto_url: resolveFotoUrl(req, plain.foto_url),
    status: plain.status,
    dibuat_pada: plain.dibuat_pada,
    pelapor: plain.pelapor
      ? {
          user_id: plain.pelapor.user_id,
          username: plain.pelapor.username,
          no_telepon: plain.pelapor.no_telepon,
          alamat: plain.pelapor.alamat
        }
      : null,
    jumlah_voting: votes.length,
    tindak_lanjut: plain.tindak_lanjut
      ? {
          tindak_lanjut_id: plain.tindak_lanjut.tindak_lanjut_id,
          laporan_id: plain.tindak_lanjut.laporan_id,
          user_id: plain.tindak_lanjut.user_id,
          penulis_username: plain.tindak_lanjut.penulis
            ? plain.tindak_lanjut.penulis.username
            : "Pak Dukuh",
          isi_catatan: plain.tindak_lanjut.isi_catatan,
          dibuat_pada: plain.tindak_lanjut.dibuat_pada,
          diperbarui_pada: plain.tindak_lanjut.diperbarui_pada
        }
      : null
  };
}

async function getAntreanKelola(req, res) {
  try {
    const statusQuery = typeof req.query.status === "string" && req.query.status.trim()
      ? req.query.status.trim().toUpperCase()
      : "MENUNGGU";

    const vStatus = validateStatusLaporan(statusQuery);
    if (!vStatus.valid) {
      return res.status(400).json({ message: vStatus.message });
    }

    const semuaLaporan = await Laporan.findAll({
      attributes: ["laporan_id", "status"]
    });

    const ringkasan = {
      menunggu: semuaLaporan.filter((item) => item.status === "MENUNGGU").length,
      diproses: semuaLaporan.filter((item) => item.status === "DIPROSES").length,
      selesai: semuaLaporan.filter((item) => item.status === "SELESAI").length,
      ditolak: semuaLaporan.filter((item) => item.status === "DITOLAK").length
    };

    const antrean = await Laporan.findAll({
      where: { status: vStatus.value },
      include: [
        { model: Kategori, as: "kategori", attributes: ["kategori_id", "nama_kategori"] },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username", "no_telepon", "alamat"]
        },
        {
          model: TindakLanjut,
          as: "tindak_lanjut",
          include: [{ model: User, as: "penulis", attributes: ["user_id", "username"] }]
        },
        { model: Voting, as: "voting", attributes: ["voting_id", "user_id"] }
      ],
      order: [["dibuat_pada", "DESC"]]
    });

    const data = antrean.map((item) => formatLaporanKelola(req, item));

    return res.status(200).json({
      message: "Berhasil mengambil daftar antrean kelola laporan.",
      status_filter: vStatus.value,
      ringkasan,
      data
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil antrean kelola laporan.",
      error: error.message
    });
  }
}

async function getDetailKelola(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const laporan = await Laporan.findByPk(laporanId, {
      include: [
        { model: Kategori, as: "kategori", attributes: ["kategori_id", "nama_kategori"] },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username", "no_telepon", "alamat"]
        },
        {
          model: TindakLanjut,
          as: "tindak_lanjut",
          include: [{ model: User, as: "penulis", attributes: ["user_id", "username"] }]
        },
        { model: Voting, as: "voting", attributes: ["voting_id", "user_id"] }
      ]
    });

    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail kelola laporan.",
      data: formatLaporanKelola(req, laporan)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil detail kelola laporan.",
      error: error.message
    });
  }
}

async function updateStatusLaporan(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const { status } = req.body || {};
    const vStatus = validateStatusLaporan(status);
    if (!vStatus.valid) {
      return res.status(400).json({ message: vStatus.message });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    await laporan.update({ status: vStatus.value });

    const updated = await Laporan.findByPk(laporanId, {
      include: [
        { model: Kategori, as: "kategori", attributes: ["kategori_id", "nama_kategori"] },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username", "no_telepon", "alamat"]
        },
        {
          model: TindakLanjut,
          as: "tindak_lanjut",
          include: [{ model: User, as: "penulis", attributes: ["user_id", "username"] }]
        },
        { model: Voting, as: "voting", attributes: ["voting_id", "user_id"] }
      ]
    });

    return res.status(200).json({
      message: `Status laporan berhasil diperbarui menjadi ${vStatus.value}.`,
      data: formatLaporanKelola(req, updated)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat memperbarui status laporan.",
      error: error.message
    });
  }
}

module.exports = {
  formatLaporanKelola,
  getAntreanKelola,
  getDetailKelola,
  updateStatusLaporan
};
