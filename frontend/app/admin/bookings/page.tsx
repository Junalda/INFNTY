'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type Booking = {
  id: string;
  start: string;
  end: string;
  room: { name: string };
  user: { name: string };
};

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (!token) return;
    api
      .adminBookings(token)
      .then((res) => setBookings(res.items ?? []))
      .catch(() => setBookings([]));
  }, [token]);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Bookings control</h1>
        <p className="text-sm text-black/60">Block maintenance, force-cancel, and manage waitlists.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <div className="grid gap-3 text-sm">
          {bookings.map((booking) => (
            <div key={booking.id} className="rounded-2xl border border-black/10 px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{booking.room.name}</p>
                  <p className="text-black/60">
                    {new Date(booking.start).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' })} →
                    {new Date(booking.end).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
                  </p>
                </div>
                <div className="text-right text-xs text-black/50">{booking.user.name}</div>
              </div>
            </div>
          ))}
          {bookings.length === 0 && <p className="rounded-2xl border border-dashed border-black/10 px-4 py-3 text-black/60">No bookings yet.</p>}
        </div>
      </div>
    </div>
  );
}
