import { describe, expect, it } from 'vitest';
import { computeCommission } from './affiliate.helpers.js';

describe('affiliate helpers', () => {
  it('calculates commission with cents precision', () => {
    expect(computeCommission(24900, 0.2)).toBe(49.8);
  });

  it('returns zero when values invalid', () => {
    expect(computeCommission(-100, 0.2)).toBe(0);
    expect(computeCommission(1000, 0)).toBe(0);
  });
});
