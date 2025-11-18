# Backend Specification

## API surface

### Auth
| Endpoint | Method | Description |
| --- | --- | --- |
| `/auth/register` | POST | Email/password signup + locale preference. |
| `/auth/login` | POST | Password login; returns httpOnly cookie + refresh token. |
| `/auth/magic-link` | POST | Sends signed link valid for 15 minutes. |
| `/auth/oauth/:provider` | GET | OAuth (Apple, Google) callback. |
| `/auth/password/reset` | POST | Initiate + confirm password reset. |
| `/auth/2fa` | POST | Enable/disable TOTP. |

### Member self-service
| Endpoint | Method | Notes |
| --- | --- | --- |
| `/me` | GET | Profile + subscription summary + credit balances. |
| `/bookings/me` | GET | Authenticated member booking history with room context + status. |
| `/bookings` | POST | Create hourly or day-pass bookings (deducts credits if needed). |
| `/bookings/{id}` | DELETE | Cancel booking + auto-refund hours before cutoff. |
| `/me/invoices` | GET | Paginated invoices with signed download URLs. |
| `/me/events` | GET | Upcoming events scoped to the member (status, RSVPs, song requests). |
| `/events/{id}/rsvp` | POST/DELETE | Join waitlist/RSVP or cancel RSVP. |
| `/events/{id}/songs` | POST | Submit song/performance request. |
| `/payments/checkout` | POST | Mock checkout for subscription, top-up, or event ticket. |

### Booking + room endpoints
| Endpoint | Method | Description |
| `/rooms/:id/availability?date=` | GET | 24h availability grid combining bookings + maintenance blocks. |
| `/bookings` | GET | Admin booking feed with filters (roomId, status). |
| `/bookings` | POST | Member booking creation (hours/day pass) enforcing credit logic. |
| `/bookings/{id}` | DELETE | Cancel booking, optionally refunding hours. |
| `/admin/rooms` | GET/POST/PATCH | CRUD rooms, capacities, equipment, day-pass limits. |
| `/admin/rooms/{id}/blocks` | POST | Block maintenance windows. |

### Subscriptions, credits, billing
| Endpoint | Method | Description |
| `/subscriptions/start` | POST | Begin plan for authenticated member (allocates monthly hours + history entry). |
| `/subscriptions/change-plan` | POST | Change current plan + top up with new allowance. |
| `/subscriptions/cancel` | POST | Cancel active plan (status → `CANCELED`, keeps ledger consistent). |
| `/subscriptions/resume` | POST | Resume the most recent cancelled plan. |
| `/subscriptions/me` | GET | Subscription + remaining hours. |
| `/admin/subscriptions` | GET | Admin feed for auditing memberships. |
| `/admin/subscriptions/{id}` | PATCH | Admin adjustments (status, renewal dates, plan). |
| `/admin/users/{id}/hours` | POST | Admin-issued hours/credits recorded in `CreditLedger`. |
| `/admin/plans` | GET/POST/PATCH | Manage plans + pricing. |
| `/payments/checkout` | POST | Create mock checkout intent (subscription, top-up, event). |
| `/webhooks/payments` | POST | Update payments after provider callbacks. |

### Admin & support
| Endpoint | Method | Description |
| `/admin/users` | GET/PATCH | Search + update members (role, status, phone). |
| `/admin/users/{id}/hours` | POST | Manual credit adjustments with reasons. |
| `/admin/bookings` | GET | Bird's-eye view filtered by room/date. |
| `/admin/rooms` | GET/POST/PATCH | CRUD + maintenance blocks. |
| `/admin/plans` | GET/POST/PATCH | Manage plan catalog. |
| `/admin/events` | GET/POST/PATCH/DELETE | Admin CRUD for events, capacity, and waitlists. |
| `/admin/audit-logs` | GET | Paginated audit entries with filters. |
| `/admin/jobs/renewals` | POST | Manual trigger for the subscription renewal worker. |

## Subscription & credit rules

1. Plan catalog is seeded from the four Sprint offerings (`basic`, `pro`, `unlimited`, `premium`). Each subscription start/change/cancel/resume call cancels any active record, creates a `SubscriptionHistory` entry, and allocates the new monthly hours (unless the plan is unlimited).
2. The renewal worker (`startSubscriptionRenewalJob`) polls active subscriptions and when `renewsAt <= now` it performs rollover (`BalanceSource=rollover` respecting caps), allocates the new monthly block, and records a `history` entry with `action=renewal`. If a subscription sits in `PAST_DUE` for >48h the worker auto-cancels with `action=auto_cancel` so admins can follow up.
3. All hour grants flow through `HourBalance` + `CreditLedger` so monthly allocations, admin goodwill credits, rollovers, and top-ups have an auditable entry. `getRemainingHours` aggregates the non-expired balances for `/subscriptions/me` and `/me`.
4. Bookings automatically block members when their aggregate `HourBalance` is lower than the required minutes for the requested slot. Unlimited plans bypass the deduction but still log usage.
5. `/payments/checkout` with `type=topup` requires a `hours` value. The backend stores the requested hours in `Payment.metadata` and, when `/webhooks/payments` reports `status=succeeded`, writes a `HourBalance` row with `source=topup` and matching `CreditLedger` entry. Subscription payments toggle subscription status via `subscriptionService.handlePaymentSuccess|Failure`.

## Booking logic

1. **Timezone**: All datetime inputs converted to UTC but API responses clarify `Europe/Amsterdam`. Room availability queries accept `?date=YYYY-MM-DD`.
2. **Conflict prevention**: Service-level overlap checks for room + member + published events plus DB `RoomBlock` enforcement. Users cannot book overlapping windows and maintenance blocks/events surface in `GET /rooms/:id/availability`.
3. **Session duration**: `BOOKING_CONSTANTS` enforce 60-minute minimum / 6-hour maximum slots.
4. **Credits**: Hourly bookings deduct from `HourBalance` via FIFO; unlimited plans bypass deduction. Cancellation before 24h cutoff refunds to a credit ledger.
5. **Day passes**: Each room defines optional `dayPassLimit` per day. Counts consider confirmed + hold bookings to reserve inventory.
6. **Maintenance blocks**: Admin `RoomBlock`s show up in availability responses and block new bookings automatically.
7. **Hold logic**: Soft-holds removed for Sprint 2; all accepted bookings immediately set `status=CONFIRMED` yet still respect cancellation windows.
8. **Auditability**: Every credit add/deduct writes to `CreditLedger` with references back to the booking/admin.

## Event flows
1. Admins create new events via `/events` or `/admin/events` (protected by role guards). Records can optionally attach to `Room` IDs to automatically block bookings in that window.
2. Members call `/me/events` to hydrate the dashboard rail + dedicated page. Each response includes the member's RSVP so the UI can show remaining capacity and their status.
3. `/events/:id/rsvp` toggles the member between confirmed and waitlist states using helper logic that calculates `waitlistOrder` for overflow seats.
4. Members can cancel their RSVP via `DELETE /events/:id/rsvp`, freeing a spot so the service promotes the earliest waitlisted user.
5. `/events/:id/songs` or `/events/:id/request-song` stores optional song/performance requests so studio staff can prep the set list.

## Payments
- `/payments/checkout` issues a `clientSecret` derived from `PAYMENT_PROVIDER_KEY` so frontend flows can progress without Stripe credentials. Every checkout creates a `PaymentLog` entry so finance teams can audit attempts.
- `/webhooks/payments` enforces an `x-infnty-signature` header (`PAYMENT_WEBHOOK_SECRET`). When a `topup` payment succeeds the webhook handler drops the purchased hours into `HourBalance` (`source=topup`) and appends to the `CreditLedger`. Subscription payments update the Subscription status (`ACTIVE` on success, `PAST_DUE` on failure) so the renewal worker can auto-cancel if needed.
- VAT + invoice generation remains on the backlog; invoices currently echo Payment metadata.

## Notifications
- Channels: Email (Postmark), SMS/WhatsApp (Twilio). Notification table stores payload, template, status, error.
- Trigger matrix:
  - booking created/updated/cancelled
  - low balance (<4h)
  - day pass reminder (1h before start)
  - password reset, admin added hours, invoice failed/succeeded
- Use translation keys; locale pulled from user profile.

## Audit trail
- Every admin action writes to `AuditLog` with actor, entity, diff, IP, user agent.
- Immutable append-only table; expose filters by actor, entityType, date.

## Search
- Command palette hits `/search?q=` endpoint returning combined results. Rooms/bookings/users use Postgres FTS; FAQ uses Algolia.
- Responses normalized: `{type, id, title, subtitle, url}`.

## Performance targets
- P95 API latency < 400ms.
- Booking conflict check within 60ms for 5k concurrent users.
- Webhook processing within 5s to keep billing state current.

## Testing strategy
- **Unit**: Vitest exercises booking-rule math, subscription-period helpers, and event waitlist logic.
- **Integration**: Supertest-based smoke tests cover `/health`, `/auth/login`, `/payments/checkout`, `/bookings/me`, `/webhooks/payments`, `/subscriptions/cancel` with mocked services.
- **Next steps**: add Prisma-backed integration suites + Playwright E2E to cover booking + admin credit adjustments.

## Sprint 4 updates

- Added `/me/credits` for member ledger visibility plus `/admin/users/:id/ledger` for staff investigations.
- `/rooms` and `/rooms/:id/availability` now include opening hours + blocks, enforcing configurable refund windows.
- `/admin/rooms/:id/opening-hours`, `/admin/payments/:id/refund`, and `/admin/analytics/overview` power the new admin tooling.
- Payment integration runs through a provider abstraction (Stripe-ready) with webhook signature validation and idempotent `PaymentLog` entries keyed by provider event IDs.
- Affiliate/referral tracking persists via `Affiliate`, `AffiliateReferral`, and `AffiliateCommission` models, with endpoints for admins (`/admin/affiliates`) and partners (`/affiliates/mine`).
