import { Router } from "express";
import { z } from "zod";
import { requireAuth, toProfile } from "./auth.middleware";
import { hashPassword, verifyPassword } from "./security";
import type { User } from "./User";

export const usersRouter = Router();
usersRouter.use(requireAuth);

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(40).nullable().optional(),
  // Mały obrazek zakodowany w base64; zmniejsza go przeglądarka
  avatar: z.string().max(80_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .nullable().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(8).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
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
  if (!input.success) { res.status(400).json({ error: "Nowe hasło musi mieć od 8 do 72 znaków" }); return; }

  const user: User = res.locals.user;
  if (!(await verifyPassword(input.data.currentPassword, user.passwordHash))) {
    res.status(400).json({ error: "Obecne hasło jest nieprawidłowe" });
    return;
  }

  await user.update({
    passwordHash: await hashPassword(input.data.newPassword),
    resetTokenHash: null,
    resetTokenExpiresAt: null,
  });
  res.json({ message: "Hasło zostało zmienione" });
});
