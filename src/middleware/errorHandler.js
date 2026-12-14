import { Prisma } from "@prisma/client";

const PRISMA_STATUS = {
  P2002: 409, // Unique constraint
  P2025: 404, // Record not found
  P2003: 409  // Foreign-key constraint
};

export function errorHandler(err, req, res, next) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const status = PRISMA_STATUS[err.code];
    if (status) {
      const messages = {
        P2002: "A record with this unique value already exists.",
        P2025: "Record not found.",
        P2003: "Related record does not exist or is still in use."
      };
      return res.status(status).json({ error: messages[err.code] });
    }
  }

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
}
