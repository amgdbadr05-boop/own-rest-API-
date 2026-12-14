import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { validateBody } from "../middleware/validate.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

const bookSchema = z.object({
  isbn: z.string().trim().length(13, "ISBN must contain exactly 13 characters."),
  title: z.string().trim().min(1, "Title is required."),
  stock: z.number().int().min(0).default(1)
});

const idFromParams = (req) => {
  const id = req.params.id;
  if (!/^[a-fA-F0-9]{24}$/.test(id)) throw new HttpError(400, "Invalid book ID. Expected a 24-character MongoDB ObjectId.");
  return id;
};

// GET /api/books?q=javascript&page=1
router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const take = 20;
  const q = String(req.query.q ?? "");

  const [books, total] = await Promise.all([
    prisma.book.findMany({
      where: { title: { contains: q, mode: "insensitive" } },
      orderBy: { title: "asc" },
      skip: (page - 1) * take,
      take
    }),
    prisma.book.count({
      where: { title: { contains: q, mode: "insensitive" } }
    })
  ]);

  res.status(200).json({ page, limit: take, total, data: books });
});

// GET /api/books/:id
router.get("/:id", async (req, res) => {
  const book = await prisma.book.findUnique({ where: { id: idFromParams(req) } });
  if (!book) throw new HttpError(404, "Book not found.");
  res.status(200).json(book);
});

// POST /api/books
router.post("/", validateBody(bookSchema), async (req, res) => {
  const book = await prisma.book.create({ data: req.body });
  res.status(201).json(book);
});

// PUT /api/books/:id - replace the editable book fields
router.put("/:id", validateBody(bookSchema), async (req, res) => {
  const id = idFromParams(req);
  const book = await prisma.book.update({
    where: { id },
    data: req.body
  });
  res.status(200).json(book);
});

export default router;
