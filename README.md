# Warehouse Inventory System

**Project 2 — Warehouse Inventory System**

## Technology stack

| Layer           | Technology                         |
| --------------- | ---------------------------------- |
| Backend         | NestJS (TypeScript), REST API      |
| ORM             | Prisma                             |
| Database        | PostgreSQL                         |
| Authentication  | JWT (access and refresh tokens)    |
| Frontend        | React (TypeScript), Tailwind CSS   |
| Package manager | Yarn                               |

## How to run

Requirements: Docker, Node.js 24 (see `.nvmrc`) and Corepack. Run `corepack enable` to use the Yarn version of the project.

Install the dependencies and create the environment file:

```bash
cd backend && yarn install && cp .env.example .env
cd ../frontend && yarn install
```

In `backend/.env`, fill `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `SEED_ADMIN_PASSWORD` (at least 5 characters). The two secrets must differ. Run this once for each secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Prepare the database (in `backend/`):

```bash
yarn db:up
yarn db:deploy
yarn db:seed
yarn db:seed:demo   # optional: demo users, counterparties and products
```

Start each application in its own terminal:

```bash
yarn start:dev   # in backend/: http://localhost:3000, Swagger at /api/docs
yarn dev         # in frontend/: http://localhost:5173
```

Log in at http://localhost:5173 as `admin@example.com` with your `SEED_ADMIN_PASSWORD`. With demo data you can also use `roman.manager@warehouse.example`, `roman.storekeeper@warehouse.example` or `roman.accountant@warehouse.example`, password `qwerty`.

Diagrams are in the [`diagrams/`](diagrams/) folder.
