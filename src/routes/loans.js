import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { validateBody } from "../middleware/validate.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

const createLoanSchema = z.object({
  bookId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  memberId: z.string().regex(/^[a-fA-F0-9]{24}$/)
});

const updateLoanSchema = z.object({
  returned: z.literal(true)
});

const idFromParams = (req) => {
  const id = req.params.id;
  if (!/^[a-fA-F0-9]{24}$/.test(id)) throw new HttpError(400, "Invalid loan ID. Expected a 24-character MongoDB ObjectId.");
  return id;
};

// GET /api/loans - related book and member data are loaded in one query.
router.get("/", async (req, res) => {
  const loans = await prisma.loan.findMany({
    orderBy: { borrowedAt: "desc" },
    include: {
      book: { select: { id: true, title: true, isbn: true } },
      member: { select: { id: true, name: true, email: true } }
    }
  });
  res.status(200).json({ count: loans.length, data: loans });
});

// GET /api/loans/:id
router.get("/:id", async (req, res) => {
  const loan = await prisma.loan.findUnique({
    where: { id: idFromParams(req) },
    include: {
      book: { select: { id: true, title: true, isbn: true } },
      member: { select: { id: true, name: true, email: true } }
    }
  });
  if (!loan) throw new HttpError(404, "Loan not found.");
  res.status(200).json(loan);
});

// POST /api/loans - decrement stock and create the loan atomically.
router.post("/", validateBody(createLoanSchema), async (req, res) => {
  const { bookId, memberId } = req.body;

  const loan = await prisma.$transaction(async (tx) => {
    const { count } = await tx.book.updateMany({
      where: { id: bookId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } }
    });

    if (count === 0) {
      const bookExists = await tx.book.findUnique({ where: { id: bookId }, select: { id: true } });
      if (!bookExists) throw new HttpError(404, "Book not found.");
      throw new HttpError(409, "Book is out of stock.");
    }

    return tx.loan.create({ data: { bookId, memberId } });
  });

  res.status(201).json(loan);
});

// PUT /api/loans/:id - return a borrowed book once.
router.put("/:id", validateBody(updateLoanSchema), async (req, res) => {
  const id = idFromParams(req);

  const updatedLoan = await prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });
    if (!loan) throw new HttpError(404, "Loan not found.");
    if (loan.returnedAt) throw new HttpError(409, "This loan has already been returned.");

    const updated = await tx.loan.update({
      where: { id },
      data: { returnedAt: new Date() }
    });

    await tx.book.update({
      where: { id: loan.bookId },
      data: { stock: { increment: 1 } }
    });

    return updated;
  });

  res.status(200).json(updatedLoan);
});

export default router;
