module.exports = (sequelize, DataTypes) => {
  const TindakLanjut = sequelize.define(
    "TindakLanjut",
    {
      tindak_lanjut_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      laporan_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      isi_catatan: {
        type: DataTypes.STRING(300),
        allowNull: false
      },
      dibuat_pada: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      },
      diperbarui_pada: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: "tindak_lanjut",
      timestamps: false
    }
  );

  TindakLanjut.associate = (models) => {
    TindakLanjut.belongsTo(models.Laporan, {
      foreignKey: "laporan_id",
      as: "laporan",
      onDelete: "CASCADE"
    });
    TindakLanjut.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "penulis"
    });
  };

  return TindakLanjut;
};
