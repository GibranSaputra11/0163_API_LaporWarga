module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      user_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      username: {
        type: DataTypes.STRING(30),
        allowNull: false
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      no_telepon: {
        type: DataTypes.STRING(15),
        allowNull: false
      },
      alamat: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      peran: {
        type: DataTypes.ENUM("WARGA", "PAK_DUKUH"),
        allowNull: false,
        defaultValue: "WARGA"
      }
    },
    {
      tableName: "user",
      timestamps: false
    }
  );

  User.associate = (models) => {
    User.hasMany(models.Laporan, {
      foreignKey: "user_id",
      as: "laporan"
    });
    User.hasMany(models.TindakLanjut, {
      foreignKey: "user_id",
      as: "tindak_lanjut"
    });
    User.hasMany(models.Komentar, {
      foreignKey: "user_id",
      as: "komentar"
    });
    User.hasMany(models.Voting, {
      foreignKey: "user_id",
      as: "voting"
    });
  };

  return User;
};
