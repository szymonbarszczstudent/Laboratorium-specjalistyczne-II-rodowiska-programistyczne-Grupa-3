import { Router } from "express";
import { Post } from "./Post";

export const postsRouter = Router();

postsRouter.get("/", async (req, res) => {
  const sort = req.query.sort === "author" ? "author" : "date";

  const posts = await Post.findAll();

  posts.sort((first, second) => {
    if (sort === "author") {
      return first.author.localeCompare(second.author, "pl")
        || second.createdAt.getTime() - first.createdAt.getTime();
    }

    return second.createdAt.getTime() - first.createdAt.getTime();
  });

  res.json(posts);
});
