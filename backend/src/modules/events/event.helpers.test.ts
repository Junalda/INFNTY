import { describe, expect, it } from 'vitest';
import { determineRsvpStatus, promoteNext } from './event.helpers.js';

describe('event helper logic', () => {
  it('confirms RSVP when capacity available', () => {
    const result = determineRsvpStatus(2, 5);
    expect(result.status).toBe('confirmed');
    expect(result.waitlistOrder).toBeNull();
  });

  it('waitlists when capacity reached', () => {
    const result = determineRsvpStatus(5, 5);
    expect(result.status).toBe('waitlist');
    expect(result.waitlistOrder).toBe(1);
  });

  it('increments waitlist order for multiple overflow seats', () => {
    const result = determineRsvpStatus(8, 5);
    expect(result.waitlistOrder).toBe(4);
  });

  it('promotes earliest waitlist entry', () => {
    const pick = promoteNext([
      { id: 'b', waitlistOrder: 4 },
      { id: 'a', waitlistOrder: 1 }
    ]);
    expect(pick?.id).toBe('a');
  });
});
