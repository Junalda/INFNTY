# Infrastructure & DevOps Plan

## Environments
| Environment | Purpose | Notes |
| --- | --- | --- |
| Local | Developer machines via Docker Compose | Postgres, Redis, Mailhog, MinIO, Stripe CLI. |
| Preview | Every PR via Vercel preview + Fly.io staging app | Isolated Postgres branch on Neon. |
| Production | Customer-facing | Geo: Amsterdam primary, backup in Frankfurt. |

## Services
- **Frontend**: Vercel project `infnty-hub-web`.
- **Backend**: Fly.io app `infnty-hub-api` (autoscale between 1-3 v2 machines, `ams` primary, `cdg` backup).
- **Database**: Neon Postgres with branching; point-in-time recovery and nightly snapshots to S3.
- **Object storage**: Cloudflare R2 (or AWS S3) bucket `infnty-hub-assets` for invoices, exports, FAQ images.
- **Redis/Queue**: Upstash Redis for BullMQ queues.
- **Monitoring**: Sentry (dsn documented in env), Grafana Cloud (Prometheus metrics), BetterStack uptime checks.

## Deployment workflow
1. Push to `main` triggers CI (lint, type-check, test, e2e smoke).
2. On success, Github Action deploys Next.js via Vercel + API via Fly (blue/green release).
3. Database migrations run using `pnpm prisma migrate deploy` in Fly release task.
4. Seed data (demo) invoked via `pnpm db:seed --env=staging`.
5. Local/staging parity can be tested with `docker compose -f docker-compose.yml -f docker-compose.staging.yml up --build` which reuses the same images but flips env vars to staging defaults.

## CI/CD pipeline
- GitHub Actions workflow matrix (Node 20, pnpm 8).
- Steps: checkout → pnpm install → lint → test → build → upload coverage to Codecov.
- Secrets pulled from GitHub OIDC → AWS for R2 (temporary creds) and to Vercel/Fly via CLIs.

## Observability
- **Logs**: Structured JSON logs piped to BetterStack Logtail; include `requestId`, `userId`, `role`.
- **Metrics**: Prometheus exporters (Nest + Postgres) scrape CPU, latency, queue depth.
- **Tracing**: OpenTelemetry instrumentation forwarded to Grafana Tempo.
- **Alerts**: PagerDuty service with runbook links for booking failures, payment webhook delays, low queue consumers.

## Backups & DR
- Neon PITR + hourly WAL backups; nightly export to S3 (30-day retention).
- Object storage versioning enabled; lifecycle policy cleans after 90 days.
- Disaster scenario: restore Neon branch, redeploy Fly app referencing restored DB, invalidate Vercel cache.

## Secrets & config
- Use Doppler projects `infnty-hub-dev`, `infnty-hub-prod`.
- Secrets injected at build/runtime. Sensitive keys: STRIPE_SECRET, NEXTAUTH_SECRET, DATABASE_URL, S3 credentials, TWILIO keys, POSTMARK tokens.
- Environment variable catalog lives in this doc appendix.

### Env var catalog (excerpt)
| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. |
| `NEXTAUTH_SECRET` | Auth.js encryption key. |
| `AUTH_MAGIC_LINK_EXPIRY_MINUTES` | TTL for magic links. |
| `STRIPE_SECRET_KEY` | Stripe server-side key used by the payment provider adapter. |
| `STRIPE_WEBHOOK_SECRET` | Signature verification key. |
| `I18N_DEFAULT_LOCALE` | `en` or `nl`. |
| `TZ` | `Europe/Amsterdam`. |
| `PAYMENT_PROVIDER_KEY` | Mock provider secret used to mint checkout client secrets. |
| `PAYMENT_PROVIDER` | `stripe` or `mock`; defaults to `stripe` so production always expects signed webhooks. |
| `ALLOW_NEGATIVE_BALANCE` | `true` to permit the configured negative credit threshold. |

## Security
- Enforce SSO for admin GitHub/Vercel/Fly accounts.
- Dependabot weekly for npm + GitHub Actions updates.
- Container scanning via Trivy.
- WAF (Cloudflare) fronting backend; IP allowlist for admin routes optional.

## Cost controls
- Autoscale queue workers; power down staging nightly.
- Stripe test clock for automated testing of subscriptions.
- Observability budgets defined to avoid overages.
