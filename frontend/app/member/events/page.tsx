'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type EventItem = {
  id: string;
  title: string;
  description?: string;
  start: string;
  end: string;
  capacity: number;
  rsvps?: { status: string }[];
  songs?: { title: string }[];
};

export default function MemberEventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .memberEvents(token)
      .then((res) => setEvents(res.items ?? []))
      .catch(() => setEvents([]));
  }, [token]);

  const handleRsvp = async (eventId: string) => {
    if (!token) return;
    await api.rsvpEvent(token, eventId);
    setMessage('RSVP saved.');
    const res = await api.memberEvents(token);
    setEvents(res.items ?? []);
  };

  const handleCancel = async (eventId: string) => {
    if (!token) return;
    await api.cancelRsvp(token, eventId);
    setMessage('RSVP canceled.');
    const res = await api.memberEvents(token);
    setEvents(res.items ?? []);
  };

  const handleSong = async (eventId: string, title: string) => {
    if (!token || !title) return;
    await api.submitSong(token, eventId, { title });
    setMessage('Song request submitted.');
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Community events</h1>
        <p className="text-sm text-black/60">Join INFNTY jam sessions, masterclasses, and community meetups.</p>
      </header>
      {message && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{message}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {events.map((event) => {
          const confirmed = event.rsvps?.filter((r) => r.status === 'confirmed').length ?? 0;
          const myStatus = event.rsvps?.[0]?.status;
          return (
            <article key={event.id} className="rounded-3xl border border-black/5 bg-white p-6 shadow">
              <h2 className="text-xl font-semibold">{event.title}</h2>
              <p className="text-sm text-black/60">
                {new Date(event.start).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
              </p>
              {event.description && <p className="mt-2 text-sm text-black/70">{event.description}</p>}
              <p className="mt-2 text-xs uppercase tracking-wide text-black/50">
                {confirmed}/{event.capacity} spots · {myStatus ? myStatus.toUpperCase() : 'No RSVP'}
              </p>
              <div className="mt-4 flex flex-col gap-2 md:flex-row">
                <button
                  className="rounded-full bg-black px-4 py-2 text-sm text-white"
                  onClick={() => handleRsvp(event.id)}
                >
                  RSVP / Join waitlist
                </button>
                {myStatus && (
                  <button
                    className="rounded-full border border-black/10 px-4 py-2 text-sm"
                    onClick={() => handleCancel(event.id)}
                  >
                    Cancel RSVP
                  </button>
                )}
                <SongRequestForm onSubmit={(title) => handleSong(event.id, title)} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function SongRequestForm({ onSubmit }: { onSubmit: (title: string) => void }) {
  const [title, setTitle] = useState('');

  return (
    <form
      className="flex flex-1 gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(title);
        setTitle('');
      }}
    >
      <input
        className="flex-1 rounded-full border border-black/10 px-4 py-2 text-sm"
        placeholder="Song request"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button className="rounded-full border border-black/10 px-4 py-2 text-sm" type="submit">
        Submit
      </button>
    </form>
  );
}
