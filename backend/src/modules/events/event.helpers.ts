export function determineRsvpStatus(confirmedCount: number, capacity: number) {
  if (confirmedCount < capacity) {
    return { status: 'confirmed', waitlistOrder: null } as const;
  }
  return { status: 'waitlist', waitlistOrder: confirmedCount - capacity + 1 } as const;
}

export function promoteNext(waitlist: { id: string; waitlistOrder: number | null }[]) {
  const sorted = [...waitlist].sort((a, b) => (a.waitlistOrder ?? 0) - (b.waitlistOrder ?? 0));
  return sorted[0];
}
