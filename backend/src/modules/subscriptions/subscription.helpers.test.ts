import { describe, expect, it } from 'vitest';
import { nextPeriodWindow, planAllowsUnlimited, shouldRollover, determineChangeType } from './subscription.helpers.js';

describe('subscription helpers', () => {
  it('calculates next period window', () => {
    const base = new Date('2024-01-15T00:00:00Z');
    const { start, end } = nextPeriodWindow(base);
    expect(start.toISOString()).toBe(base.toISOString());
    expect(end.getUTCMonth()).toBe(1);
  });

  it('detects unlimited plans', () => {
    expect(planAllowsUnlimited(null)).toBe(true);
    expect(planAllowsUnlimited(10)).toBe(false);
  });

  it('limits rollover to cap', () => {
    expect(shouldRollover(12, 5)).toBe(5);
  });

  it('allows unlimited rollover when cap missing', () => {
    expect(shouldRollover(7)).toBe(7);
  });

  it('detects change type', () => {
    expect(determineChangeType('plan_a', 'plan_b')).toBe('plan_change');
  });

  it('returns renewal when plan ids match', () => {
    expect(determineChangeType('plan_a', 'plan_a')).toBe('renewal');
  });

  it('treats zero hours as limited plan', () => {
    expect(planAllowsUnlimited(0)).toBe(false);
  });
});
