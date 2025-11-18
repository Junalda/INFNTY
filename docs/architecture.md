# INFNTY Hub – System Architecture

This document enumerates the architectural decisions for the INFNTY Hub platform so the frontend, backend, infra, and operations teams can collaborate on a shared blueprint.

## High-level overview

```
┌──────────────┐   HTTPS    ┌──────────────┐       gRPC/Webhooks      ┌──────────────┐
│  Web / PWA   │ ◀────────▶ │  API Gateway │ ◀──────────────────────▶ │  3rd Parties │
│ Next.js 14   │            │  NestJS 10   │                          │ Stripe, Twilio│
└──────────────┘            └──────────────┘                          └──────────────┘
        │                             │                                        │
        │  React Query / TRPC         │ Prisma ORM + CQRS                      │
        ▼                             ▼                                        ▼
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                               PostgreSQL (Neon)                                      │
│ users, bookings, balances, rooms, plans, payments, invoices, audit logs, notifications│
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### Sprint 2 implementation snapshot
- **Backend runtime**: Express + Prisma (TypeScript) matching the module boundaries described below. JWT auth + Zod validation wrap every endpoint and mock Stripe-like payments via `/payments/checkout`.
- **Frontend runtime**: Next.js App Router + Tailwind/shadcn with shared layouts for Members/Admins, React context auth, and mocked API clients wired to the Express backend.
- **Data layer**: Prisma schema now includes `SubscriptionHistory`, `CreditLedger`, `RoomBlock`, and event tables so booking credits + RSVPs are persisted with auditability.
- **Docker stack**: `docker-compose` runs backend, frontend, PostgreSQL, and Prisma Studio with seeded plans/rooms ready for exploration.

### Frontend (Member + Admin)
- **Next.js App Router** for streaming layouts, nested routes, and server actions.
- **shadcn/ui + TailwindCSS** themed to Apple-minimal aesthetic with pipa-rose accents.
- **React Query** handles server cache + optimistic updates (bookings, balances).
- **Command palette** (cmd/ctrl+k) built on cmdk, exposing GraphQL search results.
- **Internationalization** via `next-intl` (English/Nederlands) with per-user locale stored on the profile.
- **Authentication** through Auth.js client helpers + secure httpOnly session cookies (JWT strategy).
- **Accessibility**: focus traps, high-contrast colors, semantic HTML, `prefers-reduced-motion` toggles.

### Backend
- **NestJS 10** with modules per bounded context (auth, bookings, billing, content, support, audit).
- **REST + GraphQL hybrid**: REST for auth/payment webhooks, GraphQL for dashboard queries/mutations.
- **Prisma ORM** with connection pooling via Prisma Accelerate.
- **CQRS** patterns for heavy analytics (queries via read replicas, commands via primary DB).
- **Background jobs** handled by **BullMQ** on Redis (Fly.io Upstash) for email notifications, invoice PDFs, waitlist processing.
- **Stripe + Adyen/iDEAL** via webhooks for payment events, invoice creation, refunds, and credit notes.
- **Audit logging** with structured JSON persisted in Postgres + streamed to S3 for retention.

### Infrastructure
- **Frontend** deployed on Vercel (prod + preview).
- **Backend** on Fly.io with autoscaling, health checks, and region pinning to `ams` primary.
- **Database** on Neon (PostgreSQL 15) with point-in-time recovery + nightly logical backups shipped to S3-compatible storage.
- **Object storage**: R2/MinIO for invoices, exports, signed documents.
- **Secrets** stored in Doppler → synced to Vercel/Fly.
- **Monitoring** via Sentry (frontend/backend), OpenTelemetry traces, and Grafana Cloud dashboards.
- **Uptime** checks from BetterStack; PagerDuty rotation for on-call Studio Manager.

## Domain boundaries

| Bounded Context | Ownership | Description |
| --- | --- | --- |
| Identity & Access | Platform squad | Auth, MFA, sessions, roles, impersonation. |
| Booking Engine | Studio squad | Rooms, availability, holds, cancellations, policies. |
| Billing & Balances | Finance squad | Plans, payments, invoices, Stripe integration, VAT. |
| Content & Support | Ops squad | FAQs, announcements, SLA tracking, support workflows. |
| Analytics & Reporting | BizOps squad | Utilization, revenue KPIs, CSV exports, audit feeds. |

Each context publishes events on a shared event bus (`booking.created`, `invoice.paid`, `hours.adjusted`). Downstream services subscribe for data syncing and automation.

## Data flow highlights

1. **Booking creation**
   - Member selects slot → frontend requests `/rooms/{id}/availability`.
   - Backend returns availability matrix (15-min increments) in Europe/Amsterdam timezone.
   - User submits booking → API validates conflicts, plan allowances, and hold windows.
   - Upon success: `booking.created` event triggers email, push notification, audit entry, and optional Stripe charge (day pass).

2. **Hour rollover**
   - Nightly cron job iterates over subscriptions → calculates rollover up to plan cap → writes to `HourBalance` with expiry.
   - Expired balances automatically deducted; notifications dispatched when balance < threshold.

3. **Payments**
   - Stripe Checkout for upgrades/day passes; Billing Portal for payment methods.
   - Webhooks processed via dedicated endpoint verifying signatures, creating `Payment` rows, linking invoices, applying credits.

4. **Command palette search**
   - GraphQL resolver merges results from Postgres full-text search + Algolia index for FAQs.
   - Return typed results (user, booking, invoice, FAQ). Frontend uses type to deep-link.

## Security posture
- RBAC enforced server-side with policy guards; Super Admin privileges required for environment settings.
- httpOnly cookies + SameSite strict; CSRF tokens on mutating endpoints.
- Brute-force protection (rate limiters via Redis + BotD integration).
- Admin IP allowlist optional (per role) with bypass tokens for travel.
- GDPR compliance: data export/delete flows, minimal PII retention, encrypted at rest (Postgres + S3 SSE).

## Scaling considerations
- Booking table indexed by `(roomId, start, end)` and `(userId, start)` to ensure fast conflict detection.
- Timezone conversions handled centrally using Luxon; DB stores UTC.
- Multi-region read replicas possible via Neon; background jobs process near-real-time sync.
- Observability: every request includes `x-request-id`; logs shipped to OpenSearch for searchability.

## Next architectural milestones
1. Implement GraphQL schema + codegen for shared types between frontend/backend.
2. Introduce Temporal.io (optional) for long-running workflows (e.g., refund approvals, waitlist auto-fill).
3. Evaluate WebRTC door cameras integration for optional check-in/out.
