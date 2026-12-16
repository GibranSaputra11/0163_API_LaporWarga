module.exports = (sequelize, DataTypes) => {
  const Voting = sequelize.define(
    "Voting",
    {
      voting_id: {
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
      }
    },
    {
      tableName: "voting",
      timestamps: false,
      indexes: [
        {
          unique: true,
          fields: ["user_id", "laporan_id"],
          name: "voting_user_laporan_unique"
        }
      ]
    }
  );

  Voting.associate = (models) => {
    Voting.belongsTo(models.Laporan, {
      foreignKey: "laporan_id",
      as: "laporan",
      onDelete: "CASCADE"
    });
    Voting.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "pemilih"
    });
  };

  return Voting;
};
