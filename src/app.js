import express from "express";
import booksRouter from "./routes/books.js";
import membersRouter from "./routes/members.js";
import loansRouter from "./routes/loans.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "NusaPerpus API is running." });
});

app.use("/api/books", booksRouter);
app.use("/api/members", membersRouter);
app.use("/api/loans", loansRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

app.use(errorHandler);

export default app;
