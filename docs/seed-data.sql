-- Seed data for demo environments aligned with Sprint 2 schema
INSERT INTO "User" (id, name, email, phone, role, locale, status, password)
VALUES
  ('usr_admin', 'Farah Idrissi', 'admin@infntyhub.com', '+31600000000', 'SUPER_ADMIN', 'en', 'ACTIVE', '$2b$12$KIXa36/e7CqM9J6qc6yuueJkFh2RFxYDs2fzjGZm4G6dkhOCIAL5G'),
  ('usr_member1', 'Lina van Dijk', 'member@infntyhub.com', '+31611111111', 'MEMBER', 'nl', 'ACTIVE', '$2b$12$KIXa36/e7CqM9J6qc6yuueJkFh2RFxYDs2fzjGZm4G6dkhOCIAL5G');

INSERT INTO "Room" (id, name, location, equipment, capacity, dayPassLimit, isActive)
VALUES
  ('room_a', 'Studio A', 'INFNTY Hub Amsterdam', '{"Drum kit","Guitar amps","Neumann U87"}', 6, 4, true),
  ('room_b', 'Studio B', 'INFNTY Hub Amsterdam', '{"Piano","Shure SM7B","Apollo x8"}', 4, 3, true);

INSERT INTO "Plan" (id, name, slug, monthlyPrice, hoursPerMonth, perks)
VALUES
  ('plan_basic', 'Basic', 'basic', 14900, 8, '{"perks":["24/7 access"]}'),
  ('plan_pro', 'Pro', 'pro', 24900, 20, '{"perks":["Priority booking","Guest pass"]}'),
  ('plan_unlimited', 'Unlimited', 'unlimited', 34900, NULL, '{"perks":["Unlimited hours"]}');

INSERT INTO "Subscription" (id, userId, planId, status, periodStart, periodEnd, renewsAt)
VALUES
  ('sub_member1', 'usr_member1', 'plan_pro', 'ACTIVE', NOW() - INTERVAL '15 days', NOW() + INTERVAL '15 days', NOW() + INTERVAL '15 days');

INSERT INTO "SubscriptionHistory" (id, subscriptionId, planId, action, status)
VALUES
  ('sub_hist_1', 'sub_member1', 'plan_pro', 'start', 'ACTIVE');

INSERT INTO "HourBalance" (id, userId, hoursAvailable, expiresAt, source)
VALUES
  ('bal_member1_main', 'usr_member1', 12, NOW() + INTERVAL '15 days', 'monthly'),
  ('bal_member1_rollover', 'usr_member1', 4, NOW() + INTERVAL '45 days', 'rollover');

INSERT INTO "CreditLedger" (id, userId, delta, source, reason)
VALUES
  ('ledger_1', 'usr_member1', 12, 'monthly', 'Initial allocation');

INSERT INTO "Booking" (id, userId, roomId, start, "end", type, status)
VALUES
  ('book_1', 'usr_member1', 'room_a', TIMESTAMP WITH TIME ZONE '2024-07-10 14:00:00+02', TIMESTAMP WITH TIME ZONE '2024-07-10 16:00:00+02', 'hours', 'CONFIRMED');

INSERT INTO "RoomBlock" (id, roomId, start, "end", reason)
VALUES
  ('block_1', 'room_b', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 4 hours', 'Maintenance');

INSERT INTO "Event" (id, title, start, "end", capacity, location, status, createdById)
VALUES
  ('event_jam', 'Summer Jam', NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 3 hours', 25, 'INFNTY Hub', 'published', 'usr_admin');

INSERT INTO "Payment" (id, userId, amount, currency, method, status, invoiceUrl)
VALUES
  ('pay_1', 'usr_member1', 24900, 'EUR', 'card', 'succeeded', 'https://example.com/invoice/pay_1.pdf');

INSERT INTO "Notification" (id, userId, channel, type, payload, status)
VALUES
  ('notif_1', 'usr_member1', 'email', 'booking.confirmed', '{"bookingId":"book_1"}', 'sent');

INSERT INTO "AuditLog" (id, actorId, action, entityType, entityId, metadata)
VALUES
  ('audit_1', 'usr_admin', 'USER_HOURS_ADJUSTED', 'HourBalance', 'bal_member1_main', '{"delta":2,"reason":"Goodwill"}');
