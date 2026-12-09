import express, { Router } from "express";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "./config";
import { requireAuth } from "./auth.middleware";

// Pliki dołączane do treści wpisów (obrazki, GIF-y, filmy) trzymamy obok bazy
export const uploadsDir = path.resolve(path.dirname(config.dbFile), "uploads");

const types: Record<string, { ext: string; maxBytes: number }> = {
  "image/png": { ext: "png", maxBytes: 10_000_000 },
  "image/jpeg": { ext: "jpg", maxBytes: 10_000_000 },
  "image/webp": { ext: "webp", maxBytes: 10_000_000 },
  "image/gif": { ext: "gif", maxBytes: 20_000_000 },
  "video/mp4": { ext: "mp4", maxBytes: 100_000_000 },
  "video/webm": { ext: "webm", maxBytes: 100_000_000 },
};
const MAX_BYTES = 100_000_000;

export const uploadsRouter = Router();

// GET /api/uploads/<plik> — publiczne, bez wykonywania treści jako HTML
uploadsRouter.use(express.static(uploadsDir, {
  index: false,
  setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
}));

// POST /api/uploads — surowe bajty pliku, typ w nagłówku Content-Type
uploadsRouter.post(
  "/",
  requireAuth,
  express.raw({ type: Object.keys(types), limit: MAX_BYTES }),
  async (req, res) => {
    const type = types[(req.headers["content-type"] ?? "").split(";")[0].trim()];
    if (!type) { res.status(415).json({ error: "Dozwolone pliki: JPG, PNG, WebP, GIF, MP4 i WebM" }); return; }

    const body: unknown = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0) { res.status(400).json({ error: "Plik jest pusty" }); return; }
    if (body.length > type.maxBytes) {
      res.status(413).json({ error: `Plik jest za duży (maksymalnie ${type.maxBytes / 1_000_000} MB)` });
      return;
    }

    mkdirSync(uploadsDir, { recursive: true });
    const name = `${randomBytes(12).toString("hex")}.${type.ext}`;
    await writeFile(path.join(uploadsDir, name), body);
    res.status(201).json({ url: `/api/uploads/${name}` });
  },
);
