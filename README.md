# NusaPerpus API — Express + Prisma + MongoDB

A REST API based on the user's Database Management with Express.js tutorial, adapted for MongoDB.

## Stack

- Node.js and Express 5
- MongoDB (Atlas or local replica set)
- Prisma ORM 6
- Zod request validation

## 1. Requirements

- Node.js 20+
- Local MongoDB Server configured as a replica set (Compass is optional GUI)
- VS Code REST Client extension (optional, for `test-api.http`)

## 2. Configure MongoDB

This project is configured for MongoDB Compass with a local MongoDB Server.

Copy `.env.example` to `.env`:

```env
DATABASE_URL="mongodb://127.0.0.1:27017/nusaperpus?replicaSet=rs0"
PORT=3000
```

Compass is the GUI; make sure the MongoDB Server service is running too. The database name is `nusaperpus`.

**Important:** this API uses Prisma transactions when borrowing and returning books. MongoDB transactions require a replica set, even for local development. Configure your local MongoDB Server with replica set name `rs0`, then run `rs.initiate()` once in `mongosh`. A standalone MongoDB server will not support those transaction endpoints.

## 3. Install and prepare the database

```bash
npm install
npx prisma generate
npx prisma db push
```

MongoDB does not use Prisma's SQL migration workflow. `prisma db push` synchronizes the Prisma schema with the MongoDB database. It does not create SQL migration files.

Open Prisma Studio:

```bash
npx prisma studio
```

## 4. Start the API

```bash
npm run dev
```

Base URL: `http://localhost:3000`

Health check: `GET http://localhost:3000/health`

## 5. Resources and endpoints

All endpoints are prefixed with `/api`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/books` | List books; supports `?q=term&page=1` |
| GET | `/books/:id` | Get one book |
| POST | `/books` | Create a book |
| PUT | `/books/:id` | Replace book fields |
| GET | `/members` | List members |
| GET | `/members/:id` | Get one member and loan count |
| POST | `/members` | Create a member |
| PUT | `/members/:id` | Replace member fields |
| GET | `/loans` | List loans with book and member details |
| GET | `/loans/:id` | Get one loan with relations |
| POST | `/loans` | Borrow a book and decrement stock |
| PUT | `/loans/:id` | Return a loan and restore stock |

MongoDB IDs are 24-character ObjectId strings. Create the book and member first, then copy their returned `id` values into the loan request.

### Create book

```json
{
  "isbn": "9780131103627",
  "title": "The C Programming Language",
  "stock": 3
}
```

### Create member

```json
{
  "name": "Ahmed Ali",
  "email": "ahmed@example.com"
}
```

### Borrow a book

```json
{
  "bookId": "COPY_BOOK_OBJECT_ID_HERE",
  "memberId": "COPY_MEMBER_OBJECT_ID_HERE"
}
```

### Return a loan

```json
{
  "returned": true
}
```

For books and members, PUT requires all editable fields. For loans, PUT performs the return operation.

## 6. Status codes

- `200` — successful GET or PUT.
- `201` — record created.
- `400` — invalid body or malformed ObjectId.
- `404` — record or route not found.
- `409` — duplicate ISBN/email, unavailable stock, or already-returned loan.
- `500` — unexpected server error.

## 7. Project structure

```text
nusaperpus-prisma-mongodb-api/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── lib/prisma.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validate.js
│   ├── routes/
│   │   ├── books.js
│   │   ├── members.js
│   │   └── loans.js
│   ├── utils/httpError.js
│   ├── app.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── test-api.http
```

## 8. How this follows the tutorial

1. **Model:** Prisma schema defines Book, Member, Loan, unique values, ObjectId fields, relations, and indexes.
2. **Query:** Express routes use Prisma `findMany`, `findUnique`, `create`, and `update`.
3. **Protect:** Zod validates request bodies; unique constraints prevent duplicate ISBN/email; centralized middleware maps Prisma errors to HTTP statuses.
4. **Relations:** `GET /api/loans` uses `include` to load book and member details.
5. **Transactions:** Borrowing decrements stock and creates a loan atomically. Returning updates the return date and restores stock atomically.
6. **Shared client:** `src/lib/prisma.js` creates one Prisma Client for the whole app.

## 9. Important differences from the tutorial's SQL example

- The tutorial's shown datasource and `.env` example use PostgreSQL. This project uses `provider = "mongodb"` and a MongoDB connection URL.
- MongoDB documents use ObjectId identifiers, represented by Prisma as `String` with `@db.ObjectId`.
- Use `npx prisma db push`, not `prisma migrate dev`.
- MongoDB transactions require a replica set. Use MongoDB Atlas or configure a local replica set.
- The API keeps the tutorial's model → query → protect approach and its HTTP status-code conventions.
