module.exports = (sequelize, DataTypes) => {
  const Kategori = sequelize.define(
    "Kategori",
    {
      kategori_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      nama_kategori: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
      }
    },
    {
      tableName: "kategori",
      timestamps: false
    }
  );

  Kategori.associate = (models) => {
    Kategori.hasMany(models.Laporan, {
      foreignKey: "kategori_id",
      as: "laporan"
    });
  };

  return Kategori;
};
