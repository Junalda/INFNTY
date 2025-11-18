'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/auth-context';

type Availability = {
  bookings: Array<{ id: string; start: string; end: string; type: string }>;
  blocks: Array<{ id: string; start: string; end: string; reason: string }>;
  events: Array<{ id: string; title: string; start: string; end: string }>;
  openingHours: Array<{ dayOfWeek: number; openMinutes: number; closeMinutes: number }>;
};

type Room = { id: string; name: string; location: string };

export function BookingCalendar() {
  const { token } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [message, setMessage] = useState<string>('');
  const [form, setForm] = useState({ start: '09:00', end: '11:00', type: 'hours' });

  useEffect(() => {
    if (!token) return;
    api.rooms(token).then((res) => {
      setRooms(res.items ?? []);
      setSelectedRoom((res.items?.[0]?.id as string) ?? '');
    });
  }, [token]);

  useEffect(() => {
    if (!token || !selectedRoom) return;
    api.roomAvailability(token, selectedRoom, date).then((res) => setAvailability(res.items));
  }, [token, selectedRoom, date]);

  const openingWindow = useMemo(() => {
    if (!availability) return '24/7';
    const day = new Date(date).getUTCDay();
    const window = availability.openingHours?.find((entry) => entry.dayOfWeek === day);
    if (!window) return 'Closed';
    const format = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    return `${format(window.openMinutes)} – ${format(window.closeMinutes)} (local)`;
  }, [availability, date]);

  const createBooking = async () => {
    if (!token || !selectedRoom) return;
    const startISO = `${date}T${form.start}:00.000Z`;
    const endISO = `${date}T${form.end}:00.000Z`;
    try {
      await api.createBooking(token, { roomId: selectedRoom, start: startISO, end: endISO, type: form.type as 'hours' | 'daypass' });
      setMessage('Booking created. Refreshing availability…');
      const refreshed = await api.roomAvailability(token, selectedRoom, date);
      setAvailability(refreshed.items);
    } catch (error) {
      setMessage('Unable to create booking. Check credits, conflicts, or opening hours.');
    }
  };

  return (
    <section className="rounded-3xl border border-black/10 bg-white p-6 shadow">
      <div className="flex flex-wrap items-center gap-3">
        <select className="rounded-2xl border border-black/10 px-4 py-2" value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)}>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name} · {room.location}
            </option>
          ))}
        </select>
        <input type="date" className="rounded-2xl border border-black/10 px-4 py-2" value={date} onChange={(e) => setDate(e.target.value)} />
        <span className="text-xs text-black/60">Opening window: {openingWindow}</span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">Existing reservations</p>
          <ul className="mt-2 space-y-2 text-sm">
            {availability?.bookings?.map((booking) => (
              <li key={booking.id} className="rounded-2xl bg-black/5 px-4 py-2">
                {new Date(booking.start).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' })} –
                {new Date(booking.end).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' })}
                <span className="ml-2 text-xs uppercase text-black/40">{booking.type}</span>
              </li>
            ))}
            {availability?.blocks?.map((block) => (
              <li key={block.id} className="rounded-2xl bg-rose-50 px-4 py-2 text-rose-600">
                Blocked {new Date(block.start).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam' })} –
                {new Date(block.end).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam' })}: {block.reason}
              </li>
            ))}
            {availability?.bookings?.length === 0 && availability?.blocks?.length === 0 && (
              <li className="rounded-2xl bg-black/5 px-4 py-2 text-black/60">No holds for this day.</li>
            )}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">Request a slot</p>
          <div className="mt-2 grid gap-2 text-sm">
            <label className="flex items-center justify-between rounded-2xl border border-black/10 px-4 py-2">
              <span>Start</span>
              <input type="time" value={form.start} onChange={(e) => setForm((prev) => ({ ...prev, start: e.target.value }))} className="bg-transparent text-right" />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-black/10 px-4 py-2">
              <span>End</span>
              <input type="time" value={form.end} onChange={(e) => setForm((prev) => ({ ...prev, end: e.target.value }))} className="bg-transparent text-right" />
            </label>
            <select className="rounded-2xl border border-black/10 px-4 py-2" value={form.type} onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}>
              <option value="hours">Deduct from balance</option>
              <option value="daypass">Use Day Pass</option>
            </select>
            <button className="rounded-full bg-black px-5 py-2 text-sm text-white" onClick={createBooking}>
              Confirm slot
            </button>
            {message && <p className="text-xs text-black/60">{message}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
