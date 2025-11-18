# INFNTY Hub Platform

Sprint 3 graduates the repository from documentation-only scaffolding to a runnable full-stack foundation with subscription logic, bookings, credits, events, mock payments, and now the production-ready renewal engine, admin CRUD console, and hardened payment + validation layers. Use this repo to run the INFNTY Studio experience locally end-to-end.

## Repository structure

```
README.md                  ← quickstart + architectural summary
docker-compose.yml         ← local stack (frontend + backend + Postgres + Prisma Studio)
backend/                   ← Express + Prisma API scaffold
frontend/                  ← Next.js App Router shell for member/admin portals
prisma/schema.prisma       ← relational data model for PostgreSQL/Prisma
/docs
  ├─ architecture.md       ← end-to-end system view
  ├─ backend.md            ← API contract + booking logic
  ├─ frontend.md           ← UX system, routing, and component map
  ├─ infra.md              ← deployment + observability plan
  ├─ runbook.md            ← day-2 operations playbook
  └─ seed-data.sql         ← sample records for demos
```

## Quickstart

1. **Install toolchain**
   - Node.js ≥ 20 (for direct development)
   - Docker Desktop or Colima for the compose stack

2. **Clone + bootstrap**

   ```bash
   git clone git@github.com:infnty/infnty-hub.git
   cd infnty-hub

   # environment files for Sprint 1 scaffolding
   # optional: override defaults (docker compose already consumes the *.env.example files)
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local

   # install dependencies (optional when using Docker only)
   (cd backend && npm install)
   (cd frontend && npm install)
   ```

3. **Run everything with Docker Compose**

   ```bash
   docker compose up --build
   ```

   - Frontend → http://localhost:3000 (Next.js App Router member/admin shells)
   - Backend → http://localhost:4000 (Express API matching `docs/backend.md`)
   - Database → PostgreSQL on `localhost:5432` (user/pass: `infnty` / `infnty`)
   - Prisma Studio → http://localhost:5555 for data inspection
   - Use `POST /auth/register` to create a member account, then upgrade roles via the Admin Portal (seed admin credentials live in [`docs/seed-data.sql`](docs/seed-data.sql)).

   The compose file mounts source code for hot reloads so you can edit backend/ or frontend/ locally without rebuilding.

4. **Manual workflows (without Docker)**

   ```bash
   # Backend
   cd backend && npm install && npm run dev

   # Frontend (needs NEXT_PUBLIC_API_URL env var)
   cd frontend && npm install && npm run dev
   ```

5. **Testing**

   ```bash
   cd backend && npm run test
   ```

   Vitest now covers booking rules (6 cases), subscription helpers (7 cases), event RSVP math (4 cases), plus 4 HTTP integration smokes that hit `/health`, `/auth/login`, `/payments/checkout`, `/bookings/me`, `/webhooks/payments`, and `/subscriptions/cancel` via Supertest. The suites run without touching the network thanks to targeted module mocks.

6. **Deployment**

   - Frontend → Vercel production + preview environments
   - Backend → Fly.io (two regions) with autoscaling + managed Postgres (Neon)
   - Env vars + secrets documented in [`docs/infra.md`](docs/infra.md)

## Sprint 3 highlights

- **Subscription lifecycle + cron** – `/subscriptions/start|change-plan|cancel|resume|me` wire into a renewal worker (`startSubscriptionRenewalJob`) that auto-allocates credits, performs rollover, and cancels past-due memberships after 48h of failed renewals. Admins can patch `/admin/subscriptions/:id` or adjust credits via the ledger-backed endpoints.
- **Booking engine** – `/bookings` now blocks conflicts with room maintenance and room-linked events, exposes history in `/bookings/me`, and `/rooms/:id/availability` returns bookings + blocks + published events for the selected day.
- **Events & community** – Event records can target specific rooms, have waitlists, and expose `/events/:id/rsvp`, `/events/:id/request-song`, admin CRUD (`/admin/events`) plus member RSVPs surfaced through `/me/events`.
- **Admin console** – Additional React/Next.js pages for subscriptions, events, and paginated user management pair with new Express admin routes for users, rooms, plans, subscriptions, events, and audit logs. Navigation now mirrors the IA documented in Sprint 1.
- **Payments hardening** – `/payments/checkout` logs every attempt, `/webhooks/payments` enforces signature validation (`x-infnty-signature`), writes `PaymentLog` entries, and toggles subscription status on success/failure so renewal job + ledger stay consistent.
- **Validation + roles** – Zod validation covers all new bodies, JWT middleware enforces role access, password hashing stays via bcrypt, and API errors standardize on AppError (400/401/403/409/422).
- **Testing + CI prep** – New unit suites cover subscription helper edge cases and event waitlist logic while the integration spec now touches bookings, webhooks, and subscription cancellation so Sprint 3 keeps regression safety despite the larger surface area.

## Sprint 4 additions

- **Real payments adapter** – checkout + webhook flows now run through a provider abstraction (Stripe-ready with signature validation and event-level idempotency). Admins can invoke `/admin/payments/:id/refund`, and every transition lands in `PaymentLog` with provider event IDs.
- **Credit + refund governance** – booking cancellations respect configurable refund windows, members can audit their ledger from the Balance page, and admins get block/override tools with AuditLog trails.
- **Deep admin console** – rooms include maintenance blocks + opening hours, analytics tiles highlight utilisation/revenue, affiliates/commission tracking has its own section, and CSV exports live inside the Events tab.
- **Calendar & events polish** – members can browse availability via the booking calendar, see conflicts in real time, and RSVP or submit song requests inline; events honour waitlists and export participant lists for staff.
- **Affiliates & analytics** – affiliate codes map to referrals + commission ledgers, while `/admin/analytics/overview` surfaces room occupancy and revenue mix for quick reporting.
- **Ops hardening** – rate limiting protects auth/payments, docker-compose gained a staging override, payment env vars/documentation were expanded, and new tests cover commission math, opening-hours validation, and analytics routing.

## Next steps

1. Swap the mock payment adapter with Stripe/Mollie using the new provider abstraction and webhook signature plumbing.
2. Layer Auth.js/NextAuth on the frontend so the login route plugs into real MFA + OAuth providers.
3. Expand automated testing: add Prisma test harness + Playwright coverage for booking → cancellation → refund loops.
4. Deploy to Vercel/Fly using the docker-compose images as build artifacts; wire observability sinks outlined in [`docs/infra.md`](docs/infra.md).
5. Wire GitHub Actions (added under `.github/workflows/ci.yml`) to your org repository and plug real secrets for staging/prod envs described in `docs/runbook.md`.

Contributions welcome via issues and pull requests; please keep the documentation in sync as new features land.
