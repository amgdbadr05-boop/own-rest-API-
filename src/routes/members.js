import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { validateBody } from "../middleware/validate.js";
import { HttpError } from "../utils/httpError.js";

const router = Router();

const memberSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters."),
  email: z.string().trim().email("A valid email is required.")
});

const idFromParams = (req) => {
  const id = req.params.id;
  if (!/^[a-fA-F0-9]{24}$/.test(id)) throw new HttpError(400, "Invalid member ID. Expected a 24-character MongoDB ObjectId.");
  return id;
};

// GET /api/members
router.get("/", async (req, res) => {
  const members = await prisma.member.findMany({
    orderBy: { id: "desc" },
    select: { id: true, name: true, email: true, createdAt: true, updatedAt: true }
  });
  res.status(200).json({ count: members.length, data: members });
});

// GET /api/members/:id
router.get("/:id", async (req, res) => {
  const member = await prisma.member.findUnique({
    where: { id: idFromParams(req) },
    include: { _count: { select: { loans: true } } }
  });
  if (!member) throw new HttpError(404, "Member not found.");
  res.status(200).json(member);
});

// POST /api/members
router.post("/", validateBody(memberSchema), async (req, res) => {
  const member = await prisma.member.create({ data: req.body });
  res.status(201).json(member);
});

// PUT /api/members/:id
router.put("/:id", validateBody(memberSchema), async (req, res) => {
  const member = await prisma.member.update({
    where: { id: idFromParams(req) },
    data: req.body
  });
  res.status(200).json(member);
});

export default router;
