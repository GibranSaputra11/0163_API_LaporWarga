const db = require("../models");
const { seedInitialData } = require("../seeders/seed");

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log("Database connected successfully");

    const shouldAlter = process.env.DB_SYNC_ALTER === "true";
    await db.sequelize.sync(shouldAlter ? { alter: true } : {});
    console.log("Database synchronized");

    await seedInitialData(db);
  } catch (err) {
    console.error("Database connection failed:", err.message);
    throw err;
  }
}

module.exports = connectDatabase;
