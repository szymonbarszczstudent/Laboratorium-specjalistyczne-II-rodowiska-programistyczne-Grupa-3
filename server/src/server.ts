import { config } from "./config";
import { app } from "./app";
import { sequelize } from "./db";
import "./User";
import "./Quote";
import "./PostVote";
import { addMissingPostColumns, addMissingUserColumns } from "./migrate";
import { Post } from "./Post";
import { User } from "./User";
import { hashPassword } from "./security";

async function main() {
  if (config.jwtSecret.length < 32) {
    throw new Error("Ustaw JWT_SECRET (co najmniej 32 znaki) w pliku .env");
  }

  await sequelize.authenticate();
  await sequelize.sync();
  await addMissingUserColumns();
  await addMissingPostColumns();

  const admin = await User.findOne({ where: { displayName: "Administrator" } });
  if (!admin) {
    await User.create({
      email: "administrator@local.invalid",
      passwordHash: await hashPassword("adminadmin"),
      displayName: "Administrator",
      role: "admin",
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });
  } else if (admin.role !== "admin") {
    await admin.update({ role: "admin" });
  }

  if (await Post.count() === 0) {
    await Post.bulkCreate([
      {
        title: "Projektowanie spokojnych przestrzeni",
        excerpt: "Jak świadomie dobierać światło, materiały i proporcje, aby dom stawał się miejscem odpoczynku.",
        imageUrl: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80",
        author: "Anna Kowalska",
      },
      {
        title: "Mały ogród, wielka przyjemność",
        excerpt: "Praktyczne inspiracje dla osób, które chcą stworzyć zieloną oazę na balkonie lub tarasie.",
        imageUrl: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1200&q=80",
        author: "Marek Nowak",
      },
      {
        title: "Najlepsze podróże w ciszy",
        excerpt: "Miejsca, w których warto zwolnić tempo i ponownie poczuć bliskość natury.",
        imageUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        author: "Julia Wójcik",
      },
      {
        title: "Poranny rytuał bez pośpiechu",
        excerpt: "Proste nawyki, dzięki którym pierwszy etap dnia staje się bardziej świadomy i spokojny.",
        imageUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
        author: "Anna Kowalska",
      },
      {
        title: "Weekendowa kuchnia sezonu",
        excerpt: "Kolorowe składniki, łatwe techniki i receptury idealne na leniwy weekend.",
        imageUrl: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80",
        author: "Piotr Zieliński",
      },
      {
        title: "Sztuka robienia mniej",
        excerpt: "Dlaczego ograniczenie bodźców i nadmiaru pozwala odzyskać uwagę na to, co naprawdę ważne.",
        imageUrl: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80",
        author: "Julia Wójcik",
      },
    ]);
    await sequelize.query(`UPDATE posts SET category = 'Inne' WHERE category IS NULL OR TRIM(category) = ''`);
    await sequelize.query(`UPDATE posts SET tags = '["Bez tagu"]' WHERE tags IS NULL OR TRIM(tags) = '' OR tags = '[]'`);
  }

  app.listen(config.port, "127.0.0.1", () => {
    console.log(`REST API: http://127.0.0.1:${config.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
