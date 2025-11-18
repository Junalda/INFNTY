'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';
import { BookingCalendar } from '../../../components/member/BookingCalendar';

type Booking = {
  id: string;
  start: string;
  end: string;
  type: 'hours' | 'daypass';
  room: { name: string };
};

export default function MemberBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .memberBookings(token)
      .then((res) => setBookings(res.items ?? []))
      .catch(() => setBookings([]));
  }, [token]);

  const cancelBooking = async (bookingId: string) => {
    if (!token) return;
    await api.cancelBooking(token, bookingId);
    setBookings((prev) => prev.filter((booking) => booking.id !== bookingId));
    setMessage('Booking cancelled. Credits refund automatically when eligible.');
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Bookings</h1>
        <p className="text-sm text-black/60">
          Live feed of upcoming sessions in Europe/Amsterdam. Cancel up to 24h before start for instant credit refunds.
        </p>
      </header>
      {message && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{message}</p>}
      <div className="space-y-3">
        {bookings.map((booking) => (
          <article key={booking.id} className="rounded-3xl border border-black/10 bg-white p-5 shadow">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-semibold">{booking.room.name}</p>
                <p className="text-sm text-black/60">
                  {new Date(booking.start).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' })} →
                  {new Date(booking.end).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
                </p>
                <p className="text-xs uppercase tracking-wide text-black/40">{booking.type === 'hours' ? 'Hourly' : 'Day pass'}</p>
              </div>
              <div className="flex gap-2">
                <button className="rounded-full border border-black/10 px-4 py-2 text-sm">Reschedule</button>
                <button className="rounded-full bg-black px-4 py-2 text-sm text-white" onClick={() => cancelBooking(booking.id)}>
                  Cancel
                </button>
              </div>
            </div>
          </article>
        ))}
        {bookings.length === 0 && (
          <p className="rounded-3xl border border-dashed border-black/10 bg-white p-6 text-sm text-black/60">
            No bookings yet. Use the dashboard quick actions to reserve your next rehearsal block.
          </p>
        )}
      </div>
      <BookingCalendar />
    </div>
  );
}
