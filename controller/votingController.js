const db = require("../models");

const Laporan = db.Laporan;
const Voting = db.Voting;

async function toggleVoting(req, res) {
  try {
    const laporanId = Number(req.params.id);
    if (!Number.isInteger(laporanId) || laporanId <= 0) {
      return res.status(400).json({ message: "ID laporan tidak valid." });
    }

    const laporan = await Laporan.findByPk(laporanId);
    if (!laporan) {
      return res.status(404).json({ message: "Laporan tidak ditemukan." });
    }

    const existingVote = await Voting.findOne({
      where: {
        laporan_id: laporanId,
        user_id: req.user.user_id
      }
    });

    let sudahVoting;
    if (existingVote) {
      await existingVote.destroy();
      sudahVoting = false;
    } else {
      await Voting.create({
        laporan_id: laporanId,
        user_id: req.user.user_id
      });
      sudahVoting = true;
    }

    const jumlahVoting = await Voting.count({
      where: { laporan_id: laporanId }
    });

    return res.status(200).json({
      message: sudahVoting ? "Dukungan berhasil ditambahkan." : "Dukungan berhasil dibatalkan.",
      data: {
        laporan_id: laporanId,
        sudah_voting: sudahVoting,
        jumlah_voting: jumlahVoting
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan saat memproses dukungan upvote.",
      error: error.message
    });
  }
}

module.exports = {
  toggleVoting
};
