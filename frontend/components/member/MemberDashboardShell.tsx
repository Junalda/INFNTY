'use client';

import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/auth-context';

type Booking = {
  id: string;
  start: string;
  end: string;
  room: { name: string };
};

type EventItem = { id: string; title: string; start: string };

type Profile = {
  balance: { hoursAvailable: number; source: string }[];
  subscription?: { subscription?: { plan?: { name: string } }; remainingHours: number };
};

export function MemberDashboardShell() {
  const { token } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    if (!token) return;
    api
      .memberBookings(token)
      .then((res) => setBooking(res.items?.[0] ?? null))
      .catch(() => setBooking(null));
    api
      .profile(token)
      .then((res) => setProfile(res))
      .catch(() => setProfile(null));
    api
      .events(token)
      .then((res) => setEvents(res.items ?? []))
      .catch(() => setEvents([]));
  }, [token]);

  const remaining = profile?.subscription?.remainingHours ?? 0;
  const planName = profile?.subscription?.subscription?.plan?.name ?? 'No plan';
  const progress = Math.min(100, (remaining / 20) * 100);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Remaining hours</p>
          <p className="mt-2 text-4xl font-semibold">{remaining.toFixed(1)}h</p>
          <p className="text-xs uppercase tracking-wide text-black/40">{planName}</p>
          <div className="mt-4 h-2 rounded-full bg-black/5">
            <div className="h-full rounded-full bg-rose-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-3 text-xs text-black/50">Auto top-up triggers at &lt; 5h</p>
        </div>
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Next booking</p>
          {booking ? (
            <div>
              <p className="mt-2 text-2xl font-semibold">{booking.room.name}</p>
              <p className="text-sm text-black/60">
                {new Date(booking.start).toLocaleString('en-NL', { timeZone: 'Europe/Amsterdam' })}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-black/50">No bookings scheduled.</p>
          )}
          <div className="mt-4 flex gap-3">
            <button className="flex-1 rounded-full bg-black py-2 text-white">Book Time</button>
            <button className="flex-1 rounded-full border border-black/10 py-2">Buy Hours</button>
          </div>
        </div>
      </section>
      <section className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Upcoming jams</h2>
          <a className="text-sm text-rose-500" href="/member/events">
            View all
          </a>
        </div>
        <ul className="mt-4 space-y-3 text-sm text-black/70">
          {events.slice(0, 3).map((event) => (
            <li key={event.id} className="flex items-center justify-between rounded-2xl bg-black/5 px-4 py-3">
              <span>{event.title}</span>
              <span className="text-xs text-black/50">
                {new Date(event.start).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
              </span>
            </li>
          ))}
          {events.length === 0 && <li className="rounded-2xl bg-black/5 px-4 py-3 text-black/60">No events announced.</li>}
        </ul>
      </section>
    </div>
  );
}
