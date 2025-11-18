import { describe, expect, it } from 'vitest';
import {
  calculateDurationMinutes,
  validateBookingWindow,
  overlaps,
  isRefundEligible,
  requiredHoursFromMinutes,
  ensureWithinOpeningHours
} from './booking.rules.js';

describe('booking rules', () => {
  it('calculates minutes correctly', () => {
    const start = new Date('2024-01-01T10:00:00Z');
    const end = new Date('2024-01-01T12:30:00Z');
    expect(calculateDurationMinutes(start, end)).toBe(150);
  });

  it('validates booking window', () => {
    const start = new Date('2024-01-01T10:00:00Z');
    const end = new Date('2024-01-01T11:00:00Z');
    expect(validateBookingWindow(start, end)).toBe(60);
  });

  it('throws when booking too short', () => {
    const start = new Date('2024-01-01T10:00:00Z');
    const end = new Date('2024-01-01T10:15:00Z');
    expect(() => validateBookingWindow(start, end)).toThrow();
  });

  it('detects overlap', () => {
    const start = new Date('2024-01-01T10:00:00Z');
    const end = new Date('2024-01-01T11:00:00Z');
    expect(overlaps(start, end, new Date('2024-01-01T10:30:00Z'), new Date('2024-01-01T11:30:00Z'))).toBe(true);
  });

  it('determines refund eligibility', () => {
    const start = new Date(Date.now() + 25 * 3600000);
    expect(isRefundEligible(start)).toBe(true);
  });

  it('returns required hours rounded', () => {
    expect(requiredHoursFromMinutes(135)).toBeCloseTo(2.25);
  });

  it('enforces opening hours windows', () => {
    const hours = [{ dayOfWeek: 2, openMinutes: 8 * 60, closeMinutes: 22 * 60 }];
    const start = new Date('2024-01-03T09:00:00Z');
    const end = new Date('2024-01-03T10:00:00Z');
    expect(() => ensureWithinOpeningHours(hours, start, end)).not.toThrow();
    expect(() => ensureWithinOpeningHours(hours, new Date('2024-01-03T06:00:00Z'), end)).toThrow();
  });
});
