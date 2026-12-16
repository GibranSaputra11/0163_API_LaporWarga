module.exports = (sequelize, DataTypes) => {
  const Komentar = sequelize.define(
    "Komentar",
    {
      komentar_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      laporan_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      isi_komentar: {
        type: DataTypes.STRING(300),
        allowNull: false
      },
      dibuat_pada: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: "komentar",
      timestamps: false
    }
  );

  Komentar.associate = (models) => {
    Komentar.belongsTo(models.Laporan, {
      foreignKey: "laporan_id",
      as: "laporan",
      onDelete: "CASCADE"
    });
    Komentar.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "pengirim"
    });
  };

  return Komentar;
};
