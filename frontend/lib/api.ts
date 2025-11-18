const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function authHeaders(token?: string) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {})
    }
  });

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }

  return res.json();
}

export const api = {
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: { id: string; role: string; name: string } }>(`/auth/login`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  profile: (token: string) => request(`/me`, { headers: authHeaders(token) }),
  memberBookings: (token: string) => request(`/bookings/me`, { headers: authHeaders(token) }),
  memberCredits: (token: string) => request(`/me/credits`, { headers: authHeaders(token) }),
  createBooking: (token: string, payload: { roomId: string; start: string; end: string; type: 'hours' | 'daypass' }) =>
    request(`/bookings`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  cancelBooking: (token: string, bookingId: string) =>
    request(`/bookings/${bookingId}`, { method: 'DELETE', headers: authHeaders(token) }),
  rooms: (token: string) => request(`/rooms`, { headers: authHeaders(token) }),
  roomAvailability: (token: string, roomId: string, date: string) =>
    request(`/rooms/${roomId}/availability?date=${encodeURIComponent(date)}`, { headers: authHeaders(token) }),
  adminUsers: (token: string, query?: string) =>
    request(`/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`, { headers: authHeaders(token) }),
  adminAdjustHours: (token: string, userId: string, payload: { hours: number; reason: string }) =>
    request(`/admin/users/${userId}/hours`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  adminBookings: (token: string) => request(`/admin/bookings`, { headers: authHeaders(token) }),
  adminRooms: (token: string) => request(`/admin/rooms`, { headers: authHeaders(token) }),
  saveRoom: (token: string, payload: { id?: string; name: string; location: string; capacity: number; dayPassLimit?: number | null }) =>
    request(`/admin/rooms${payload.id ? `/${payload.id}` : ''}`, {
      method: payload.id ? 'PATCH' : 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  adminRoomBlocks: (token: string, roomId: string) => request(`/admin/rooms/${roomId}/blocks`, { headers: authHeaders(token) }),
  adminOpeningHours: (token: string, roomId: string) =>
    request(`/admin/rooms/${roomId}/opening-hours`, { headers: authHeaders(token) }),
  saveOpeningHours: (token: string, roomId: string, payload: Array<{ dayOfWeek: number; openMinutes: number; closeMinutes: number }>) =>
    request(`/admin/rooms/${roomId}/opening-hours`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  adminPlans: (token: string) => request(`/admin/plans`, { headers: authHeaders(token) }),
  savePlan: (token: string, payload: { id?: string; name: string; slug: string; monthlyPrice: number; hoursPerMonth: number | null }) =>
    request(`/admin/plans${payload.id ? `/${payload.id}` : ''}`, {
      method: payload.id ? 'PATCH' : 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  subscription: (token: string) => request(`/subscriptions/me`, { headers: authHeaders(token) }),
  startSubscription: (token: string, planSlug: string) =>
    request(`/subscriptions/start`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ planSlug })
    }),
  changePlan: (token: string, planSlug: string) =>
    request(`/subscriptions/change-plan`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ planSlug })
    }),
  cancelSubscription: (token: string, reason?: string) =>
    request(`/subscriptions/cancel`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ reason }) }),
  resumeSubscription: (token: string) =>
    request(`/subscriptions/resume`, { method: 'POST', headers: authHeaders(token) }),
  events: (token: string) => request(`/events/upcoming`, { headers: authHeaders(token) }),
  memberEvents: (token: string) => request(`/me/events`, { headers: authHeaders(token) }),
  createEvent: (
    token: string,
    payload: { title: string; description?: string; start: string; end: string; capacity: number; location: string; roomId?: string | null }
  ) => request(`/events`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify(payload) }),
  rsvpEvent: (token: string, eventId: string) =>
    request(`/events/${eventId}/rsvp`, { method: 'POST', headers: authHeaders(token) }),
  cancelRsvp: (token: string, eventId: string) =>
    request(`/events/${eventId}/rsvp`, { method: 'DELETE', headers: authHeaders(token) }),
  submitSong: (token: string, eventId: string, payload: { title: string; notes?: string }) =>
    request(`/events/${eventId}/songs`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify(payload) }),
  adminEvents: (token: string) => request(`/admin/events`, { headers: authHeaders(token) }),
  adminCreateEvent: (
    token: string,
    payload: { title: string; description?: string; start: string; end: string; capacity: number; location: string; roomId?: string | null }
  ) => request(`/admin/events`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify(payload) }),
  adminUpdateEvent: (token: string, eventId: string, payload: Partial<{ title: string; start: string; end: string; status: string }>) =>
    request(`/admin/events/${eventId}`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify(payload) }),
  adminDeleteEvent: (token: string, eventId: string) =>
    request(`/admin/events/${eventId}`, { method: 'DELETE', headers: authHeaders(token) }),
  adminSubscriptions: (token: string) => request(`/admin/subscriptions`, { headers: authHeaders(token) }),
  adminUpdateSubscription: (
    token: string,
    subscriptionId: string,
    payload: Partial<{ status: string; periodEnd: string; autoTopUp: boolean; planId: string }>
  ) =>
    request(`/admin/subscriptions/${subscriptionId}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  adminAnalytics: (token: string) => request(`/admin/analytics/overview`, { headers: authHeaders(token) }),
  adminRefundPayment: (token: string, paymentId: string, reason: string) =>
    request(`/admin/payments/${paymentId}/refund`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ reason })
    }),
  adminAffiliates: (token: string) => request(`/admin/affiliates`, { headers: authHeaders(token) }),
  checkout: (
    token: string,
    payload: { type: 'subscription' | 'topup' | 'event'; amount?: number; hours?: number; referenceId?: string }
  ) => request(`/payments/checkout`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify(payload) }),
  affiliateDashboard: (token: string) => request(`/me/affiliate`, { headers: authHeaders(token) }),
  linkAffiliate: (token: string, code: string) =>
    request(`/affiliates/link`, { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ code }) })
};
