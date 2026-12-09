import { Router } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth, toProfile } from "./auth.middleware";
import { hashPassword, verifyPassword } from "./security";
import { Post } from "./Post";
import { canModify } from "./posts.routes";
import { Quote } from "./Quote";
import { User } from "./User";

export const usersRouter = Router();

// GET /api/users/:id — publiczny profil: tylko nazwa, avatar, wpisy i cytaty (bez e-maila)
usersRouter.get("/:id", optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user = Number.isSafeInteger(id) ? await User.findByPk(id) : null;
  if (!user) { res.status(404).json({ error: "Nie znaleziono użytkownika" }); return; }

  const name = user.displayName ?? `Użytkownik #${user.id}`;
  const newestFirst: [string, string][] = [["createdAt", "DESC"], ["id", "DESC"]];
  const [posts, quotes] = await Promise.all([
    Post.findAll({ where: { userId: user.id }, order: newestFirst }),
    Quote.findAll({ where: { userId: user.id }, order: newestFirst }),
  ]);

  res.json({
    id: user.id,
    name,
    avatar: user.avatar ?? null,
    createdAt: user.createdAt,
    posts: posts.map((post) => ({
      id: post.id, title: post.title, excerpt: post.excerpt, createdAt: post.createdAt,
      canEdit: res.locals.user ? canModify(post, res.locals.user) : false,
    })),
    quotes: quotes.map((quote) => ({
      id: quote.id, content: quote.content, createdAt: quote.createdAt,
      author: { id: user.id, name, avatar: user.avatar ?? null },
    })),
  });
});

usersRouter.use(requireAuth);

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(40).nullable().optional(),
  // Mały obrazek zakodowany w base64; zmniejsza go przeglądarka
  avatar: z.string().max(80_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .nullable().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Podaj obecne hasło"),
  newPassword: z.string()
    .min(8, "Nowe hasło musi mieć co najmniej 8 znaków")
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Nowe hasło może mieć maksymalnie 72 bajty (mniej znaków, jeśli zawiera polskie litery)"),
});

// PATCH /api/users/me { displayName?, avatar? }
usersRouter.patch("/me", async (req, res) => {
  const input = profileSchema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: "Niepoprawne dane profilu" }); return; }

  const user: User = res.locals.user;
  await user.update(input.data);
  res.json(toProfile(user));
});

// PUT /api/users/me/password { currentPassword, newPassword }
usersRouter.put("/me/password", async (req, res) => {
  const input = passwordSchema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: input.error.issues[0].message }); return; }

  const user: User = res.locals.user;
  if (!(await verifyPassword(input.data.currentPassword, user.passwordHash))) {
    res.status(400).json({ error: "Obecne hasło jest nieprawidłowe" });
    return;
  }
  if (input.data.currentPassword === input.data.newPassword) {
    res.status(400).json({ error: "Nowe hasło nie może być takie samo jak obecne" });
    return;
  }

  await user.update({
    passwordHash: await hashPassword(input.data.newPassword),
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });
  res.json({ message: "Hasło zostało zmienione" });
});
