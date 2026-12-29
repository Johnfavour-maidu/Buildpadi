# Buildpadi

Nigeria's construction community — buy materials from verified suppliers, hire verified
professionals, pay safely through escrow and track building projects in one place.

This repository holds **Phases 1, 2 and 3** of the web app.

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

## Phase 2 features

| Feature | Where |
| --- | --- |
| Cost estimator (materials and cost from live prices) | `/estimator` |
| Land & document checks | `/services/land-check` |
| Contractor bidding (post a job, compare bids, award → tracked project) | `/jobs`, `/jobs/new`, `/jobs/[id]` |
| Equipment rental (booking, deposit, photo handover and return) | `/equipment`, `/rentals`, `/dashboard/equipment` |
| Delivery trucks | `/services/trucks` |
| Group buying (pledge, target, orders at the deal price) | `/group-buys` |
| Material quality testing (+ "lab tested" badge on products) | `/services/quality-testing` |
| Build-from-abroad mode (foreign currency, inspections) | `/abroad`, project settings |
| Sell leftovers | `/leftovers` |
| Cleanup & disposal | `/services/cleanup` |

## Phase 3 features

| Feature | Where |
| --- | --- |
| House plan library (architects sell plans; buyers see a build-cost estimate) | `/plans`, `/dashboard/plans` |
| Training and badges (courses; passing awards a verified skill badge) | `/training`, `/admin/training` |
| Smart materials store (plain-language benefits, installers) | `/smart` |
| Pay later and financing (applications → partner lender offers) | `/financing`, `/admin/financing` |
| Full project manager (schedule, tasks, deliveries, expenses, portfolio) | `/projects/[id]/schedule`, `/tasks`, `/materials`, `/expenses`, `/projects/overview` |
| Handover and upkeep (records, warranties, contacts, maintenance reminders) | `/projects/[id]/handover` |

Financing: Buildpadi is not a lender. Admins pass applications to licensed partners and record
each partner's exact written offer; the app never invents rates.

The five services (land checks, quality testing, cleanup, trucks, site inspections) share one
flow: request → admin quotes on `/admin/services` → customer pays into safe hold → scheduled →
admin posts the result, which releases the payment.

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
  in `@demo.buildpadi.ng` together with their equipment, jobs, group deals, leftovers, smart
  products and house plans, and delete the courses whose titles end in "(demo)".
- Exchange rates for build-from-abroad are set by admins on `/admin`.

## Making someone an admin

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Admins see `/admin`, where they approve verification requests and see disputes.

## Database setup on deploy

`npm run build` first runs `scripts/db-setup.mjs`, which:

1. applies any migrations in `drizzle/` that haven't run yet (tracked in the `_bp_migrations` table), and
2. if the database has **no users at all**, fills it with sample data from `scripts/seed.mjs`
   (100 materials, 50 machines, 50 professionals, 25 house plans, suppliers, prices, courses, deals and jobs).

Sample accounts have `is_sample = true`, use `@sample.buildpadi.ng` emails, can't log in, and are labelled
"Sample" in the app. To go live, delete them: `DELETE FROM users WHERE is_sample;` (related rows go with them
where foreign keys cascade; clear products, equipment, plans and reviews for those users first if needed).

Local testing against a plain Postgres also works: point `DATABASE_URL` at `postgresql://…@localhost…`.

## Photos

Sample photos come from Unsplash (Unsplash License) and are listed with credits in
`src/lib/photo-library.json` and on `/photo-credits`.

## Support WhatsApp button

Set `NEXT_PUBLIC_SUPPORT_WHATSAPP` (e.g. `2348012345678`) in Vercel to show the floating
"Chat with us" button and the WhatsApp link in the homepage FAQ.
