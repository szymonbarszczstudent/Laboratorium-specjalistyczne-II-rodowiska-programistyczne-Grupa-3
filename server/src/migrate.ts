import { DataTypes } from "sequelize";
import { sequelize } from "./db";

// sequelize.sync() tworzy tylko brakujące tabele, więc nowe kolumny
// w istniejącej tabeli users trzeba dodać osobno (bez utraty kont).
export async function addMissingUserColumns() {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("users");

  if (!columns.displayName) {
    await queryInterface.addColumn("users", "displayName", { type: DataTypes.STRING(40), allowNull: true });
  }
  if (!columns.avatar) {
    await queryInterface.addColumn("users", "avatar", { type: DataTypes.TEXT, allowNull: true });
  }
}
