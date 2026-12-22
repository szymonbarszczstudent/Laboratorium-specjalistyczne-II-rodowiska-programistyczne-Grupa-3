import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "./config";
import { User } from "./User";

// Wpuszcza tylko żądania z ważnym JWT; konto trafia do res.locals.user
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Bearer ")) { res.sendStatus(401); return; }

  let userId: number;
  try {
    const decoded = jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ["HS256"] });
    userId = typeof decoded === "string" ? NaN : Number(decoded.sub);
  } catch {
    res.sendStatus(401); return;
  }
  if (!Number.isSafeInteger(userId) || userId < 1) { res.sendStatus(401); return; }

  const user = await User.findByPk(userId);
  if (!user) { res.sendStatus(401); return; }

  res.locals.user = user;
  next();
}

// Jak requireAuth, ale brak lub zły token nie blokuje żądania (res.locals.user zostaje puste)
export async function optionalAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization ?? "";
  if (header.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ["HS256"] });
      const userId = typeof decoded === "string" ? NaN : Number(decoded.sub);
      if (Number.isSafeInteger(userId) && userId > 0) res.locals.user = await User.findByPk(userId) ?? undefined;
    } catch { /* token nieważny — traktujemy jak gościa */ }
  }
  next();
}

export function toProfile(user: User) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName ?? null,
    avatar: user.avatar ?? null,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user: User | undefined = res.locals.user;
  if (!user || user.role !== "admin") {
    res.sendStatus(403);
    return;
  }
  next();
}
