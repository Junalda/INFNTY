'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type EventItem = { id: string; title: string; start: string; capacity: number; rsvps?: { status: string }[] };

export default function AdminEventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState({ title: '', start: '', end: '', capacity: 20, location: 'INFNTY Hub' });

  useEffect(() => {
    if (!token) return;
    api
      .adminEvents(token)
      .then((res) => setEvents(res.items ?? []))
      .catch(() => setEvents([]));
  }, [token]);

  const createEvent = async () => {
    if (!token || !form.title || !form.start || !form.end) return;
    await api.adminCreateEvent(token, form);
    const res = await api.adminEvents(token);
    setEvents(res.items ?? []);
    setForm({ title: '', start: '', end: '', capacity: 20, location: 'INFNTY Hub' });
  };

  const cancelEvent = async (eventId: string) => {
    if (!token) return;
    await api.adminUpdateEvent(token, eventId, { status: 'canceled' });
    const res = await api.adminEvents(token);
    setEvents(res.items ?? []);
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Events & jams</h1>
        <p className="text-sm text-black/60">Create jam sessions, masterclasses, and limited-seating events.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <h2 className="text-lg font-semibold">Create event</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            placeholder="Title"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            placeholder="Location"
            value={form.location}
            onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            type="datetime-local"
            value={form.start}
            onChange={(event) => setForm((prev) => ({ ...prev, start: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            type="datetime-local"
            value={form.end}
            onChange={(event) => setForm((prev) => ({ ...prev, end: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            type="number"
            value={form.capacity}
            onChange={(event) => setForm((prev) => ({ ...prev, capacity: Number(event.target.value) }))}
          />
        </div>
        <button className="mt-4 rounded-full bg-black px-4 py-2 text-sm text-white" onClick={createEvent}>
          Publish event
        </button>
      </div>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <h2 className="text-lg font-semibold">Upcoming</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {events.map((event) => (
            <li key={event.id} className="rounded-2xl bg-black/5 px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{event.title}</p>
                  <p className="text-xs text-black/60">
                    {new Date(event.start).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-black/60">
                    {event.rsvps?.filter((r) => r.status === 'confirmed').length ?? 0}/{event.capacity} confirmed
                  </span>
                  <button className="rounded-full border border-black/20 px-3 py-1 text-xs" onClick={() => cancelEvent(event.id)}>
                    Cancel
                  </button>
                </div>
              </div>
            </li>
          ))}
          {events.length === 0 && <li className="rounded-2xl bg-black/5 px-4 py-3 text-black/60">No events published.</li>}
        </ul>
      </div>
    </div>
  );
}
