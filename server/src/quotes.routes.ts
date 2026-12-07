import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "./auth.middleware";
import { Quote } from "./Quote";
import { User } from "./User";

export const quotesRouter = Router();

const quoteSchema = z.object({ content: z.string().trim().min(1).max(300) });
const newestFirst: [string, string][] = [["createdAt", "DESC"], ["id", "DESC"]];

// Odpowiedź publiczna: bez e-maila i innych danych konta
function toPublicQuote(quote: Quote, author: User) {
  return {
    id: quote.id,
    content: quote.content,
    createdAt: quote.createdAt,
    author: {
      id: author.id,
      name: author.displayName ?? `Użytkownik #${author.id}`,
      avatar: author.avatar ?? null,
    },
  };
}

// GET /api/quotes — najnowsze cytaty wszystkich użytkowników
quotesRouter.get("/", async (_req, res) => {
  const quotes = await Quote.findAll({
    include: [{ model: User, as: "author" }],
    order: newestFirst,
    limit: 30,
  });
  res.json(quotes.map((quote) => toPublicQuote(quote, quote.author!)));
});

// GET /api/quotes/mine — wszystkie cytaty zalogowanej osoby
quotesRouter.get("/mine", requireAuth, async (_req, res) => {
  const user: User = res.locals.user;
  const quotes = await Quote.findAll({ where: { userId: user.id }, order: newestFirst });
  res.json(quotes.map((quote) => toPublicQuote(quote, user)));
});

// POST /api/quotes { content }
quotesRouter.post("/", requireAuth, async (req, res) => {
  const input = quoteSchema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: "Cytat musi mieć od 1 do 300 znaków" }); return; }

  const user: User = res.locals.user;
  const quote = await Quote.create({ userId: user.id, content: input.data.content });
  res.status(201).json(toPublicQuote(quote, user));
});

// DELETE /api/quotes/:id — tylko własny cytat
quotesRouter.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const user: User = res.locals.user;
  const removed = Number.isSafeInteger(id)
    ? await Quote.destroy({ where: { id, userId: user.id } })
    : 0;

  if (!removed) { res.status(404).json({ error: "Nie znaleziono cytatu" }); return; }
  res.sendStatus(204);
});
