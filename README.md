# RINKI — Integral University Dating (MVP)

Premium, university-only dating platform MVP for Integral University students (`@iul.ac.in`).

## Stack

- Web: Next.js (App Router) + Tailwind + Framer Motion
- API: Node.js (Express) + Socket.IO
- DB: PostgreSQL (Prisma)
- Cache/queues (optional): Redis
- AI: Gemini (analysis/insights) + Groq (low-latency ranking) — stubbed in MVP

## Monorepo layout

- `apps/web`: Next.js UI
- `apps/api`: Express + Socket.IO API
- `packages/db`: Prisma schema + generated client
- `packages/shared`: shared types and utilities

## Quickstart (dev)

1. Install deps
   - `npm install`
2. Create environment files
   - Copy `apps/api/.env.example` → `apps/api/.env`
   - Copy `apps/web/.env.example` → `apps/web/.env`
3. Start Postgres (local or Docker) and set `DATABASE_URL`
4. Initialize DB
   - `npm run db:push`
5. Run dev
   - `npm run dev`

## Notes

- Auth is **university-only**: email domain must end with `@iul.ac.in`.
- MVP uses **email OTP** (one-time code) flow; production should add device binding + risk scoring.

