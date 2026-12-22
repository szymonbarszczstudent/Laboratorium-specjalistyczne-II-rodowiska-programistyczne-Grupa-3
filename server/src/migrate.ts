import { DataTypes } from "sequelize";
import { sequelize } from "./db";

// sequelize.sync() tworzy tylko brakujące tabele, więc nowe kolumny
// w istniejącej tabeli users trzeba dodać osobno (bez utraty kont).
export async function addMissingPostColumns() {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("posts");

  if (!columns.content) {
    await queryInterface.addColumn("posts", "content", { type: DataTypes.TEXT, allowNull: false, defaultValue: "" });
  }

  if (!columns.userId) {
    await queryInterface.addColumn("posts", "userId", { type: DataTypes.INTEGER, allowNull: true });
    // Starsze wpisy łączymy z kontem po nazwie, o ile pasuje dokładnie jedno konto
    await sequelize.query(`UPDATE posts SET userId = (SELECT id FROM users WHERE displayName = posts.author)
      WHERE (SELECT COUNT(*) FROM users WHERE displayName = posts.author) = 1`);
  }

  if (!columns.category) {
    await queryInterface.addColumn("posts", "category", { type: DataTypes.STRING(40), allowNull: false, defaultValue: "Inne" });
  }

  if (!columns.tags) {
    await queryInterface.addColumn("posts", "tags", { type: DataTypes.TEXT, allowNull: false, defaultValue: "[]" });
  }
  await sequelize.query(`UPDATE posts SET category = 'Inne' WHERE category IS NULL OR TRIM(category) = ''`);
  await sequelize.query(`UPDATE posts SET tags = '["Bez tagu"]' WHERE tags IS NULL OR TRIM(tags) = '' OR tags = '[]'`);

  // Wpisy dodane bez miniaturki dostawały wcześniej obrazek domyślny; teraz miniaturki nie ma
  await sequelize.query(
    "UPDATE posts SET imageUrl = '' WHERE imageUrl = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80'",
  );
}

export async function addMissingUserColumns() {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("users");

  if (!columns.displayName) {
    await queryInterface.addColumn("users", "displayName", { type: DataTypes.STRING(40), allowNull: true });
  }
  if (!columns.avatar) {
    await queryInterface.addColumn("users", "avatar", { type: DataTypes.TEXT, allowNull: true });
  }
  if (!columns.role) {
    await queryInterface.addColumn("users", "role", {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "user",
    });
  }
}
