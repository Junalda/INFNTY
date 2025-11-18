import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { env } from '../config/env.js';
import { bookingService } from '../modules/bookings/bookings.service.js';
import { paymentService } from '../modules/payments/payment.service.js';
import { subscriptionService } from '../modules/subscriptions/subscription.service.js';
import { adminService } from '../modules/admin/admin.service.js';

vi.mock('../modules/auth/auth.service.js', () => ({
  authService: {
    login: vi.fn().mockResolvedValue({ token: 'mock', user: { id: 'user', name: 'Test', email: 'test@example.com', role: 'MEMBER' } }),
    register: vi.fn().mockResolvedValue({ token: 'mock', user: { id: 'user', name: 'Test', email: 'test@example.com', role: 'MEMBER' } })
  }
}));

vi.mock('../modules/payments/payment.service.js', () => ({
  paymentService: {
    handleWebhook: vi.fn().mockResolvedValue({ id: 'pay_1', status: 'succeeded' }),
    createCheckout: vi.fn().mockResolvedValue({ paymentId: 'pay_1', clientSecret: 'mock', status: 'pending' }),
    refundPayment: vi.fn().mockResolvedValue({ id: 'pay_1', status: 'refunded' })
  }
}));

vi.mock('../modules/bookings/bookings.service.js', () => ({
  bookingService: {
    list: vi.fn().mockResolvedValue([]),
    listByUser: vi.fn().mockResolvedValue([{ id: 'booking_1' }])
  }
}));

vi.mock('../modules/subscriptions/subscription.service.js', () => ({
  subscriptionService: {
    cancelSubscription: vi.fn().mockResolvedValue({ id: 'sub_1', status: 'CANCELED' }),
    resumeSubscription: vi.fn().mockResolvedValue({ id: 'sub_1', status: 'ACTIVE' }),
    getSubscriptionSummary: vi.fn().mockResolvedValue({ subscription: null, remainingHours: 0 })
  }
}));

vi.mock('../modules/admin/admin.service.js', () => ({
  adminService: {
    analytics: vi.fn().mockResolvedValue({ bookingCounts: [], revenue: [] })
  }
}));

describe('integration smoke tests', () => {
  it('exposes health endpoint', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('logs in via auth router', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'test@example.com', password: 'secret' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBe('mock');
  });

  it('creates checkout session when authenticated', async () => {
    const token = jwt.sign({ sub: 'user_123', role: 'MEMBER' }, env.jwtSecret);
    const res = await request(app)
      .post('/payments/checkout')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'topup', amount: 1500, hours: 1 });
    expect(res.status).toBe(201);
    expect(res.body.paymentId).toBe('pay_1');
  });

  it('returns bookings for the member', async () => {
    const token = jwt.sign({ sub: 'user_456', role: 'MEMBER' }, env.jwtSecret);
    const res = await request(app).get('/bookings/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(bookingService.listByUser).toHaveBeenCalled();
  });

  it('passes signature to webhook handler', async () => {
    const res = await request(app)
      .post('/webhooks/payments')
      .set('x-infnty-signature', env.paymentWebhookSecret)
      .send({ paymentId: 'pay_1', status: 'succeeded' });
    expect(res.status).toBe(200);
    expect(paymentService.handleWebhook).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: 'pay_1' }),
      env.paymentWebhookSecret,
      expect.any(Buffer)
    );
  });

  it('allows subscription cancellation route', async () => {
    const token = jwt.sign({ sub: 'user_sub', role: 'MEMBER' }, env.jwtSecret);
    const res = await request(app)
      .post('/subscriptions/cancel')
      .set('Authorization', `Bearer ${token}`)
      .send({ reason: 'testing' });
    expect(res.status).toBe(200);
    expect(subscriptionService.cancelSubscription).toHaveBeenCalled();
  });

  it('exposes admin analytics endpoint', async () => {
    const token = jwt.sign({ sub: 'admin', role: 'ADMIN' }, env.jwtSecret);
    const res = await request(app).get('/admin/analytics/overview').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(adminService.analytics).toHaveBeenCalled();
  });
});
