module.exports = (sequelize, DataTypes) => {
  const Laporan = sequelize.define(
    "Laporan",
    {
      laporan_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      kategori_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      judul: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      patokan_lokasi: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      deskripsi: {
        type: DataTypes.STRING(300),
        allowNull: false
      },
      foto_url: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM("MENUNGGU", "DIPROSES", "SELESAI", "DITOLAK"),
        allowNull: false,
        defaultValue: "MENUNGGU"
      },
      dibuat_pada: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: "laporan",
      timestamps: false
    }
  );

  Laporan.associate = (models) => {
    Laporan.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "pelapor"
    });
    Laporan.belongsTo(models.Kategori, {
      foreignKey: "kategori_id",
      as: "kategori"
    });
    Laporan.hasOne(models.TindakLanjut, {
      foreignKey: "laporan_id",
      as: "tindak_lanjut",
      onDelete: "CASCADE",
      hooks: true
    });
    Laporan.hasMany(models.Komentar, {
      foreignKey: "laporan_id",
      as: "komentar",
      onDelete: "CASCADE",
      hooks: true
    });
    Laporan.hasMany(models.Voting, {
      foreignKey: "laporan_id",
      as: "voting",
      onDelete: "CASCADE",
      hooks: true
    });
  };

  return Laporan;
};
