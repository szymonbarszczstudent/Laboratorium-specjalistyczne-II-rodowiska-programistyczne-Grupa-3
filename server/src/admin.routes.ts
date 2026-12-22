import { Router } from "express";
import { z } from "zod";
import { requireAdmin, requireAuth } from "./auth.middleware";
import { Post } from "./Post";
import { PostVote } from "./PostVote";
import { Quote } from "./Quote";
import { hashPassword } from "./security";
import { User } from "./User";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get("/users", async (_req, res) => {
  const users = await User.findAll({ order: [["id", "ASC"]] });
  res.json(users.map((user) => ({
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  })));
});

adminRouter.get("/entries", async (_req, res) => {
  const posts = await Post.findAll({ order: [["createdAt", "DESC"], ["id", "DESC"]] });
  res.json(posts.map((post) => ({
    id: post.id,
    title: post.title,
    createdAt: post.createdAt,
  })));
});

const adminSchema = z.object({
  name: z.string().trim().min(2).max(40),
  password: z.string().min(8).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Hasło może mieć maksymalnie 72 bajty w UTF-8",
  ),
});

adminRouter.post("/admins", async (req, res) => {
  const input = adminSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ error: "Niepoprawne dane administratora" });
    return;
  }

  const slug = input.data.name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "admin";
  const email = `${slug}-${Date.now()}@local.invalid`;
  const admin = await User.create({
    email,
    passwordHash: await hashPassword(input.data.password),
    displayName: input.data.name,
    role: "admin",
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });
  res.status(201).json({
    id: admin.id,
    name: admin.displayName,
    role: admin.role,
  });
});

adminRouter.delete("/users", async (_req, res) => {
  const deleted = await User.destroy({ where: { role: "user" } });
  res.json({ deleted });
});

adminRouter.delete("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ error: "Niepoprawny identyfikator użytkownika" });
    return;
  }

  const user = await User.findByPk(id);
  if (!user) {
    res.status(404).json({ error: "Nie znaleziono użytkownika" });
    return;
  }
  if (user.role === "admin") {
    res.status(403).json({ error: "Nie można usuwać kont administratora" });
    return;
  }

  const posts = await Post.findAll({ where: { userId: id } });
  if (posts.length) {
    await PostVote.destroy({ where: { postId: posts.map((post) => post.id) } });
  }
  await Post.destroy({ where: { userId: id } });
  await Quote.destroy({ where: { userId: id } });
  await user.destroy();
  res.status(204).send();
});

adminRouter.delete("/entries", async (_req, res) => {
  await PostVote.destroy({ where: {} });
  const posts = await Post.destroy({ where: {} });
  const quotes = await Quote.destroy({ where: {} });
  res.json({ posts, quotes });
});

adminRouter.delete("/entries/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ error: "Niepoprawny identyfikator wpisu" });
    return;
  }

  await PostVote.destroy({ where: { postId: id } });
  const deleted = await Post.destroy({ where: { id } });
  if (!deleted) {
    res.status(404).json({ error: "Nie znaleziono wpisu" });
    return;
  }
  res.status(204).send();
});
