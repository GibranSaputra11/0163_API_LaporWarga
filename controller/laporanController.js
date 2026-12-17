const { Op } = require("sequelize");
const db = require("../models");
const { saveFoto, deleteFoto, resolveFotoUrl } = require("../services/storageService");
const {
  validateJudul,
  validatePatokanLokasi,
  validateDeskripsi
} = require("../utils/validator");

const Laporan = db.Laporan;
const Kategori = db.Kategori;
const User = db.User;
const TindakLanjut = db.TindakLanjut;
const Komentar = db.Komentar;
const Voting = db.Voting;

function formatLaporanRingkas(req, laporan, currentUserId) {
  const plain = laporan.toJSON ? laporan.toJSON() : laporan;
  const votes = Array.isArray(plain.voting) ? plain.voting : [];
  const jumlahVoting = votes.length;
  const sudahVoting = votes.some((v) => v.user_id === currentUserId);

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
          username: plain.pelapor.username
        }
      : null,
    jumlah_voting: jumlahVoting,
    sudah_voting: sudahVoting
  };
}

function formatLaporanDetail(req, laporan, currentUserId) {
  const plain = laporan.toJSON ? laporan.toJSON() : laporan;
  const ringkas = formatLaporanRingkas(req, plain, currentUserId);

  const tindakLanjut = plain.tindak_lanjut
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
    : null;

  const komentarList = Array.isArray(plain.komentar)
    ? [...plain.komentar]
        .sort((a, b) => new Date(a.dibuat_pada) - new Date(b.dibuat_pada))
        .map((k) => ({
          komentar_id: k.komentar_id,
          laporan_id: k.laporan_id,
          user_id: k.user_id,
          username: k.pengirim ? k.pengirim.username : "Warga",
          peran: k.pengirim ? k.pengirim.peran : "WARGA",
          isi_komentar: k.isi_komentar,
          dibuat_pada: k.dibuat_pada
        }))
    : [];

  return {
    ...ringkas,
    tindak_lanjut: tindakLanjut,
    komentar: komentarList
  };
}

async function getAllLaporan(req, res) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const kategoriIdRaw = req.query.kategori_id;
    const sort = typeof req.query.sort === "string" ? req.query.sort.trim().toLowerCase() : "terbaru";

    const where = {};

    if (search) {
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${search}%` } },
        { patokan_lokasi: { [Op.iLike]: `%${search}%` } },
        { deskripsi: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (kategoriIdRaw !== undefined && kategoriIdRaw !== "") {
      const kategoriId = Number(kategoriIdRaw);
      if (!Number.isInteger(kategoriId) || kategoriId <= 0) {
        return res.status(400).json({
          message: "Parameter kategori_id harus berupa angka bulat positif."
        });
      }
      where.kategori_id = kategoriId;
    }

    const daftarLaporan = await Laporan.findAll({
      where,
      include: [
        {
          model: Kategori,
          as: "kategori",
          attributes: ["kategori_id", "nama_kategori"]
        },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username"]
        },
        {
          model: Voting,
          as: "voting",
          attributes: ["voting_id", "user_id"]
        }
      ],
      order: [["dibuat_pada", "DESC"]]
    });

    let hasil = daftarLaporan.map((item) => formatLaporanRingkas(req, item, req.user.user_id));

    if (sort === "voting") {
      hasil.sort((a, b) => {
        if (b.jumlah_voting !== a.jumlah_voting) {
          return b.jumlah_voting - a.jumlah_voting;
        }
        return new Date(b.dibuat_pada) - new Date(a.dibuat_pada);
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil daftar laporan.",
      data: hasil
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil daftar laporan.",
      error: error.message
    });
  }
}

async function getLaporanSaya(req, res) {
  try {
    const daftarLaporan = await Laporan.findAll({
      where: { user_id: req.user.user_id },
      include: [
        {
          model: Kategori,
          as: "kategori",
          attributes: ["kategori_id", "nama_kategori"]
        },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username"]
        },
        {
          model: Voting,
          as: "voting",
          attributes: ["voting_id", "user_id"]
        }
      ],
      order: [["dibuat_pada", "DESC"]]
    });

    const hasil = daftarLaporan.map((item) => formatLaporanRingkas(req, item, req.user.user_id));

    const ringkasan = {
      total: hasil.length,
      menunggu: hasil.filter((i) => i.status === "MENUNGGU").length,
      diproses: hasil.filter((i) => i.status === "DIPROSES").length,
      selesai: hasil.filter((i) => i.status === "SELESAI").length,
      ditolak: hasil.filter((i) => i.status === "DITOLAK").length
    };

    return res.status(200).json({
      message: "Berhasil mengambil daftar laporan pribadi.",
      ringkasan,
      data: hasil
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil laporan pribadi.",
      error: error.message
    });
  }
}

async function getDetailLaporan(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({
        message: "ID laporan tidak valid."
      });
    }

    const laporan = await Laporan.findByPk(laporanId, {
      include: [
        {
          model: Kategori,
          as: "kategori",
          attributes: ["kategori_id", "nama_kategori"]
        },
        {
          model: User,
          as: "pelapor",
          attributes: ["user_id", "username"]
        },
        {
          model: TindakLanjut,
          as: "tindak_lanjut",
          include: [
            {
              model: User,
              as: "penulis",
              attributes: ["user_id", "username"]
            }
          ]
        },
        {
          model: Komentar,
          as: "komentar",
          include: [
            {
              model: User,
              as: "pengirim",
              attributes: ["user_id", "username", "peran"]
            }
          ]
        },
        {
          model: Voting,
          as: "voting",
          attributes: ["voting_id", "user_id"]
        }
      ]
    });

    if (!laporan) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan."
      });
    }

    return res.status(200).json({
      message: "Berhasil mengambil detail laporan.",
      data: formatLaporanDetail(req, laporan, req.user.user_id)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengambil detail laporan.",
      error: error.message
    });
  }
}

async function createLaporan(req, res) {
  let uploadedFotoUrl = null;
  try {
    const { judul, kategori_id, patokan_lokasi, deskripsi } = req.body || {};

    const vJudul = validateJudul(judul);
    if (!vJudul.valid) return res.status(400).json({ message: vJudul.message });

    const vLokasi = validatePatokanLokasi(patokan_lokasi);
    if (!vLokasi.valid) return res.status(400).json({ message: vLokasi.message });

    const vDeskripsi = validateDeskripsi(deskripsi, "Deskripsi masalah");
    if (!vDeskripsi.valid) return res.status(400).json({ message: vDeskripsi.message });

    const kategoriId = Number(kategori_id);
    if (!Number.isInteger(kategoriId) || kategoriId <= 0) {
      return res.status(400).json({ message: "Kategori masalah wajib dipilih." });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Foto bukti laporan wajib diunggah (format JPG atau PNG)."
      });
    }

    const kategori = await Kategori.findByPk(kategoriId);
    if (!kategori) {
      return res.status(404).json({ message: "Kategori masalah tidak ditemukan." });
    }

    uploadedFotoUrl = await saveFoto(req.file);

    const created = await Laporan.create({
      user_id: req.user.user_id,
      kategori_id: kategoriId,
      judul: vJudul.value,
      patokan_lokasi: vLokasi.value,
      deskripsi: vDeskripsi.value,
      foto_url: uploadedFotoUrl,
      status: "MENUNGGU"
    });

    const fullLaporan = await Laporan.findByPk(created.laporan_id, {
      include: [
        { model: Kategori, as: "kategori", attributes: ["kategori_id", "nama_kategori"] },
        { model: User, as: "pelapor", attributes: ["user_id", "username"] },
        { model: Voting, as: "voting", attributes: ["voting_id", "user_id"] }
      ]
    });

    return res.status(201).json({
      message: "Laporan berhasil dikirim.",
      data: formatLaporanRingkas(req, fullLaporan, req.user.user_id)
    });
  } catch (error) {
    if (uploadedFotoUrl) {
      await deleteFoto(uploadedFotoUrl);
    }
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengirim laporan.",
      error: error.message
    });
  }
}

async function updateLaporan(req, res) {
  let newUploadedFotoUrl = null;
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    if (laporan.user_id !== req.user.user_id) {
      return res.status(403).json({
        message: "Anda tidak memiliki izin untuk mengubah laporan milik pengguna lain."
      });
    }

    if (laporan.status !== "MENUNGGU") {
      return res.status(403).json({
        message: "Laporan tidak dapat diubah karena status sudah tidak Menunggu."
      });
    }

    const { judul, kategori_id, patokan_lokasi, deskripsi } = req.body || {};

    const vJudul = validateJudul(judul);
    if (!vJudul.valid) return res.status(400).json({ message: vJudul.message });

    const vLokasi = validatePatokanLokasi(patokan_lokasi);
    if (!vLokasi.valid) return res.status(400).json({ message: vLokasi.message });

    const vDeskripsi = validateDeskripsi(deskripsi, "Deskripsi masalah");
    if (!vDeskripsi.valid) return res.status(400).json({ message: vDeskripsi.message });

    const kategoriId = Number(kategori_id);
    if (!Number.isInteger(kategoriId) || kategoriId <= 0) {
      return res.status(400).json({ message: "Kategori masalah wajib dipilih." });
    }

    const kategori = await Kategori.findByPk(kategoriId);
    if (!kategori) {
      return res.status(404).json({ message: "Kategori masalah tidak ditemukan." });
    }

    const oldFotoUrl = laporan.foto_url;
    if (req.file) {
      newUploadedFotoUrl = await saveFoto(req.file);
    }

    await laporan.update({
      kategori_id: kategoriId,
      judul: vJudul.value,
      patokan_lokasi: vLokasi.value,
      deskripsi: vDeskripsi.value,
      foto_url: newUploadedFotoUrl || oldFotoUrl
    });

    if (newUploadedFotoUrl && oldFotoUrl) {
      await deleteFoto(oldFotoUrl);
    }

    const updated = await Laporan.findByPk(laporanId, {
      include: [
        { model: Kategori, as: "kategori", attributes: ["kategori_id", "nama_kategori"] },
        { model: User, as: "pelapor", attributes: ["user_id", "username"] },
        { model: Voting, as: "voting", attributes: ["voting_id", "user_id"] }
      ]
    });

    return res.status(200).json({
      message: "Perubahan laporan berhasil disimpan.",
      data: formatLaporanRingkas(req, updated, req.user.user_id)
    });
  } catch (error) {
    if (newUploadedFotoUrl) {
      await deleteFoto(newUploadedFotoUrl);
    }
    return res.status(500).json({
      message: "Terjadi kesalahan saat mengubah laporan.",
      error: error.message
    });
  }
}

async function deleteLaporan(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    const isPakDukuh = req.user.peran === "PAK_DUKUH";
    if (!isPakDukuh) {
      if (laporan.user_id !== req.user.user_id) {
        return res.status(403).json({
          message: "Anda tidak memiliki izin untuk menghapus laporan milik pengguna lain."
        });
      }
      if (laporan.status !== "MENUNGGU") {
        return res.status(403).json({
          message: "Laporan tidak dapat dihapus karena status sudah tidak Menunggu."
        });
      }
    }

    const oldFotoUrl = laporan.foto_url;
    await laporan.destroy();

    if (oldFotoUrl) {
      await deleteFoto(oldFotoUrl);
    }

    return res.status(200).json({
      message: isPakDukuh ? "Laporan spam berhasil dihapus." : "Laporan berhasil dihapus."
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat menghapus laporan.",
      error: error.message
    });
  }
}

module.exports = {
  formatLaporanRingkas,
  formatLaporanDetail,
  getAllLaporan,
  getLaporanSaya,
  getDetailLaporan,
  createLaporan,
  updateLaporan,
  deleteLaporan
};
