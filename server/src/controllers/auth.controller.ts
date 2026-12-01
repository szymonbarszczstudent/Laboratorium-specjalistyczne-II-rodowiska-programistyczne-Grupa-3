import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";
import { z } from "zod";
import { config } from "../config";
import { User } from "../User";
import { hashPassword, verifyPassword } from "../security";

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z.string().min(8).refine(
  (value) => Buffer.byteLength(value, "utf8") <= 72,
  "Hasło może mieć maksymalnie 72 bajty w UTF-8",
);

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string(),
});

export async function registerUser(req: Request, res: Response): Promise<void> {
  const input = registerSchema.safeParse(req.body);

  if (!input.success) {
    res.status(400).json({ error: "Niepoprawne dane" });
    return;
  }

  try {
    const user = await User.create({
      email: input.data.email,
      passwordHash: await hashPassword(input.data.password),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    res.status(201).json({ id: user.id, email: user.email });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      res.status(409).json({ error: "Email jest już zajęty" });
      return;
    }

    throw error;
  }
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  const input = loginSchema.safeParse(req.body);

  if (!input.success) {
    res.status(400).json({ error: "Niepoprawne dane" });
    return;
  }

  const user = await User.findOne({ where: { email: input.data.email } });

  if (!user || !(await verifyPassword(input.data.password, user.passwordHash))) {
    res.status(401).json({ error: "Nieprawidłowy email lub hasło" });
    return;
  }

  const token = jwt.sign(
    { sub: String(user.id) },
    config.jwtSecret,
    { algorithm: "HS256", expiresIn: "1h" },
  );

  res.json({ token, user: { id: user.id, email: user.email } });
}
