import { PrismaClient } from "@prisma/client";

// One shared Prisma Client for the whole application.
export const prisma = new PrismaClient();
