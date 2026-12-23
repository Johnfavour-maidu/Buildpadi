# Buildpadi

Nigeria's construction community — buy materials from verified suppliers, hire verified
professionals, pay safely through escrow and track building projects in one place.

This repository holds **Phase 1** of the web app.

## Phase 1 features

| Feature | Where |
| --- | --- |
| Price tracker (weekly material prices by city) | `/prices` |
| Find pros and artisans (directory, profiles, portfolio, reviews) | `/pros`, `/pros/[id]` |
| Materials marketplace (listings, ordering) | `/marketplace`, `/marketplace/[id]` |
| Safe payments / escrow (orders and project stages) | `/orders/[id]`, `/projects/[id]` |
| Basic project tracker (stages, site photos with time and location) | `/projects` |
| Verified profiles (badges, verification requests, admin review) | `/dashboard`, `/admin` |
| Ratings and reviews (only after a completed order or approved stage) | orders and projects |
| WhatsApp access (click-to-chat on every profile, product and order) | throughout |

> **Payments run in test mode.** Money movements are recorded in `escrow_ledger` with
> `TEST-` references and nothing is charged. `src/lib/payments.ts` is where a licensed
> provider such as Paystack gets connected before launch.

## Stack

- Next.js 15 (App Router, server actions) + TypeScript + Tailwind CSS v4
- Neon Postgres via Drizzle ORM (`src/lib/db/schema.ts`)
- Email + password auth with signed session cookies (`src/lib/auth.ts`)
- Vercel Blob for site photo uploads
- Hosted on Vercel

## Run locally

```bash
cp .env.example .env.local   # fill in DATABASE_URL and AUTH_SECRET
npm install
npm run dev
```

## Database

- Schema: `src/lib/db/schema.ts`
- Migrations: `drizzle/` (generate with `npx drizzle-kit generate`, apply with `npx drizzle-kit migrate`)
- The preview database contains sample data. Every sample account, product and price is
  labelled "demo". Delete it before launch:
  `DELETE FROM price_points WHERE source = 'demo';` and remove users with emails ending
  in `@demo.buildpadi.ng`.

## Making someone an admin

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Admins see `/admin`, where they approve verification requests and see disputes.
