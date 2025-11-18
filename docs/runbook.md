# Runbook – INFNTY Hub

Audience: Studio Managers, Support, and On-call Engineers.

## 1. Incident response
1. **Triage**
   - Acknowledge PagerDuty alert.
   - Check Grafana dashboard `INFNTY / Platform Health` for spikes.
   - Inspect Sentry issues tagged `sev:high`.
2. **Stabilize**
   - If bookings failing, disable booking creation via Feature Flag (`BOOKINGS_DISABLED=true`).
   - If payments failing, set Stripe status banner in app (Admin settings) + pause auto top-up jobs.
   - For the mock provider, rotate `PAYMENT_PROVIDER_KEY` and redeploy backend so `/payments/checkout` resumes issuing client secrets.
3. **Communicate**
   - Post update in #infnty-status Slack.
   - Email members if outage > 30 minutes using notification template `status_outage`.
4. **Resolve + postmortem**
   - After fix, create Jira incident ticket with timeline + root cause.

## 2. Manual overrides
| Task | Steps |
| --- | --- |
| Add/Deduct hours | Admin Portal → Users → {member} → Balances → "Adjust hours". Provide reason code + notes. |
| Start/change plan | Admin Portal → Users → Subscription card → choose plan → system calls `/subscriptions/start|change-plan`. |
| Force cancel booking | Admin Portal → Bookings → select booking → "Force cancel" → choose penalty rule. |
| Move booking | Drag event on admin calendar or use edit drawer; confirm notifications. |
| Issue refund | Finance → Admin Portal → Payments → select invoice → "Refund" (calls `/admin/payments/:id/refund`). Stripe + ledger update automatically. |
| Impersonate user | Admin Portal → Users → {member} → "Impersonate" (view-only). Token expires in 15 minutes. |
| Create jam session | Admin Portal → Events → "Create event" → fill title/date/capacity → announces in member portal. |
| Block maintenance | Admin Portal → Rooms → select room → "Add block"; specify start/end + reason. |

> **Refund window reminder**: cancellations ≥24h before start auto-refund credits; anything inside the window requires an admin override + optional goodwill credit via the ledger.

## 3. Data requests
- **Export bookings**: Admin → Reports → Bookings CSV. Filters by room/date. Emails signed download link.
- **GDPR data export**: Support form triggers workflow → background job packages JSON + PDF summary → email to user.
- **Data deletion**: After confirming identity, run `/admin/users/{id}/redact` endpoint → anonymizes personal fields, deletes sessions.

## 4. Maintenance
- **Rooms**: Use Admin → Rooms → Maintenance schedule to block out upcoming service windows.
- **Equipment inventory**: Update equipment list for each room; sync to public marketing site via webhook.
- **Plans & pricing**: All changes require approval from Finance. Update effective date + notify subscribers.
- **Renewal job**: The backend launches `startSubscriptionRenewalJob` on boot. If credits are not allocating at period boundaries, restart the API (Fly release) and run `POST /admin/jobs/renewals` via the Ops tunnel to trigger `runRenewalOnce()` manually.
- **Backups**: Neon takes nightly snapshots automatically. Confirm latest restore point weekly; document timestamp in this runbook. For on-prem testing use `pg_dump` with the `DATABASE_URL` from `fly secrets`.

## 5. Monitoring cheat sheet
| Alert | Likely cause | Immediate action |
| --- | --- | --- |
| Booking error rate > 5% | DB locked, conflicting deployment | Pause booking creation, check DB locks. |
| Stripe webhook backlog > 50 | Stripe outage, queue worker down | Restart worker, check Stripe status. |
| PaymentLog gap detected | Payments not logging attempts | Verify `/payments/checkout` logs entries; redeploy backend if missing. |
| Low hour balance notifications failed | Twilio/Postmark credentials expired | Rotate API keys, requeue notifications. |
| Audit log insert failures | DB storage full | Trigger cleanup job, archive old logs to S3. |

## 6. Access management
- Add/remove staff via Admin → Settings → Roles.
- Studio Manager role limited to specific locations; configure via `StudioAssignment` table.
- IP allowlist: maintain list in Cloudflare Access; emergency bypass tokens stored in 1Password vault.
- Payment webhook secret lives in `PAYMENT_WEBHOOK_SECRET`; rotate quarterly and update the mock provider/test harness.

## 7. Release checklist
1. Merge PR (ensuring CI green).
2. Confirm migrations reviewed + applied on staging.
3. Run smoke test: login, create booking, cancel booking, purchase day pass (Stripe test mode).
4. Announce deploy in Slack #infnty-engineering.

## 8. Disaster recovery drill
- Quarterly runbook rehearsal: restore Neon branch to new database, repoint Fly API, verify data integrity.
- Document findings + update infra doc.

## 9. Support macros
- **Late cancellation**: explain policy, offer goodwill credits (Admin → Credits).
- **Day pass capacity reached**: suggest alternative slot, add to waitlist.
- **Payment failed**: send invoice link + instructions to update payment method.

## 10. Contacts
| Role | Name | Channel |
| --- | --- | --- |
| Super Admin | Farah | farah@infntyhub.com |
| Platform Eng On-call | rotation | PagerDuty / #infnty-ops |
| Studio Manager | Jeroen | jeroen@infntyhub.com |
