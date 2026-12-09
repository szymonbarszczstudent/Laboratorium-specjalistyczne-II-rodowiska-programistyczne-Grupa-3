import { Router } from "express";
import type { Request, Response } from "express";
import { z } from "zod";
import { optionalAuth, requireAuth } from "./auth.middleware";
import { PostVote } from "./PostVote";
import { Post } from "./Post";
import { User } from "./User";

export const postsRouter = Router();

// Parsuje datę z zapytania; zły format = brak filtra
function parseDate(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const EDIT_WINDOW_MS = 24 * 3_600_000;
const editDeadline = (post: Post) => new Date(post.createdAt.getTime() + EDIT_WINDOW_MS);
export const canModify = (post: Post, user: User) => post.userId === user.id && Date.now() < editDeadline(post).getTime();

// Dokleja do wpisów ocenę, ocenę oglądającego oraz aktualnego autora z konta
async function serializePosts(found: Post[], viewer: User | undefined) {
  const votes = found.length ? await PostVote.findAll({ where: { postId: found.map((post) => post.id) } }) : [];
  const score = new Map<number, number>();
  const myVote = new Map<number, number>();
  for (const vote of votes) {
    score.set(vote.postId, (score.get(vote.postId) ?? 0) + vote.value);
    if (viewer && vote.userId === viewer.id) myVote.set(vote.postId, vote.value);
  }

  const ids = [...new Set(found.map((post) => post.userId).filter((id): id is number => id != null))];
  const users = new Map((await User.findAll({ where: { id: ids } })).map((user) => [user.id, user]));
  return found.map((post) => {
    const owner = post.userId == null ? undefined : users.get(post.userId);
    return {
      ...post.toJSON(),
      userId: undefined,
      authorId: owner?.id ?? null,
      score: score.get(post.id) ?? 0,
      myVote: myVote.get(post.id) ?? 0,
      canEdit: viewer ? canModify(post, viewer) : false,
      editableUntil: viewer && post.userId === viewer.id ? editDeadline(post) : null,
      author: owner ? (owner.displayName ?? `Użytkownik #${owner.id}`) : post.author,
    };
  });
}

// GET /api/posts?sort=date|author|best&from=<data>&to=<data>
postsRouter.get("/", optionalAuth, async (req, res) => {
  const sort = req.query.sort === "author" || req.query.sort === "best" ? req.query.sort : "date";
  const from = parseDate(req.query.from);
  const to = parseDate(req.query.to);

  const found = (await Post.findAll()).filter((post) =>
    (!from || post.createdAt >= from) && (!to || post.createdAt <= to));
  const posts = await serializePosts(found, res.locals.user);

  posts.sort((first, second) => {
    if (sort === "best") {
      return second.score - first.score || second.createdAt.getTime() - first.createdAt.getTime();
    }
    if (sort === "author") {
      return first.author.localeCompare(second.author, "pl")
        || second.createdAt.getTime() - first.createdAt.getTime();
    }

    return second.createdAt.getTime() - first.createdAt.getTime();
  });

  res.json(posts);
});

// GET /api/posts/:id — pojedynczy wpis
postsRouter.get("/:id", optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const post = Number.isSafeInteger(id) ? await Post.findByPk(id) : null;
  if (!post) { res.status(404).json({ error: "Nie znaleziono wpisu" }); return; }
  res.json((await serializePosts([post], res.locals.user))[0]);
});

const MAX_CONTENT_WORDS = 2000;
const MAX_IMAGE_DATA_LENGTH = 2_000_000;
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

const postSchema = z.object({
  title: z.string().trim().min(3, "Tytuł musi mieć od 3 do 160 znaków").max(160, "Tytuł musi mieć od 3 do 160 znaków"),
  excerpt: z.string().trim().max(200, "Opis może mieć maksymalnie 200 znaków"),
  content: z.string().trim().min(1, "Treść nie może być pusta").max(100_000, "Treść jest za długa")
    .refine((value) => countWords(value) <= MAX_CONTENT_WORDS, `Treść może mieć maksymalnie ${MAX_CONTENT_WORDS} słów`),
  // Adres http(s) albo obrazek wybrany z komputera (zakodowany w base64)
  imageUrl: z.string().trim().max(MAX_IMAGE_DATA_LENGTH, "Obrazek jest za duży")
    .refine((value) => {
      if (value === "") return true;
      if (value.startsWith("data:")) return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
      return value.length <= 1000 && /^https?:\/\/\S+$/i.test(value);
    }, "Obrazek musi być plikiem JPG, PNG lub WebP albo adresem zaczynającym się od http:// lub https://")
    .optional(),
});

// POST /api/posts { title, excerpt, imageUrl? } — tylko dla zalogowanych
postsRouter.post("/", requireAuth, async (req, res) => {
  const input = postSchema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: input.error.issues[0].message }); return; }

  const user: User = res.locals.user;
  const post = await Post.create({
    title: input.data.title,
    excerpt: input.data.excerpt,
    content: input.data.content,
    imageUrl: input.data.imageUrl ?? "",
    author: user.displayName ?? `Użytkownik #${user.id}`,
    userId: user.id,
  });
  res.status(201).json(post);
});

// Wczytuje wpis do edycji/usunięcia: tylko autor i tylko przez 24 godziny od publikacji
async function loadOwnPost(req: Request, res: Response): Promise<Post | null> {
  const id = Number(req.params.id);
  const post = Number.isSafeInteger(id) ? await Post.findByPk(id) : null;
  const user: User = res.locals.user;
  if (!post) { res.status(404).json({ error: "Nie znaleziono wpisu" }); return null; }
  if (post.userId !== user.id) { res.status(403).json({ error: "Możesz zmieniać tylko własne wpisy" }); return null; }
  if (!canModify(post, user)) { res.status(403).json({ error: "Minęło 24 godziny od publikacji — wpisu nie można już zmienić" }); return null; }
  return post;
}

// PUT /api/posts/:id { title, excerpt, content, imageUrl? }
postsRouter.put("/:id", requireAuth, async (req, res) => {
  const post = await loadOwnPost(req, res);
  if (!post) return;
  const input = postSchema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: input.error.issues[0].message }); return; }

  await post.update({
    title: input.data.title,
    excerpt: input.data.excerpt,
    content: input.data.content,
    imageUrl: input.data.imageUrl ?? "",
  });
  res.json((await serializePosts([post], res.locals.user))[0]);
});

// DELETE /api/posts/:id
postsRouter.delete("/:id", requireAuth, async (req, res) => {
  const post = await loadOwnPost(req, res);
  if (!post) return;
  await PostVote.destroy({ where: { postId: post.id } });
  await post.destroy();
  res.sendStatus(204);
});

// POST /api/posts/:id/vote { value: 1 | -1 | 0 } — 0 cofa ocenę
postsRouter.post("/:id/vote", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const input = z.object({ value: z.union([z.literal(1), z.literal(-1), z.literal(0)]) }).safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: "Ocena musi wynosić 1, -1 lub 0" }); return; }
  if (!Number.isSafeInteger(id) || !(await Post.findByPk(id))) { res.status(404).json({ error: "Nie znaleziono wpisu" }); return; }

  const user: User = res.locals.user;
  const where = { postId: id, userId: user.id };
  if (input.data.value === 0) {
    await PostVote.destroy({ where });
  } else {
    const existing = await PostVote.findOne({ where });
    if (existing) await existing.update({ value: input.data.value });
    else await PostVote.create({ ...where, value: input.data.value });
  }

  const total: number = (await PostVote.sum("value", { where: { postId: id } })) || 0;
  res.json({ score: total, myVote: input.data.value });
});
