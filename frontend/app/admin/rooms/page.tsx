'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type Room = { id: string; name: string; location: string; capacity: number; dayPassLimit?: number | null };

export default function AdminRoomsPage() {
  const { token } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [form, setForm] = useState({ name: '', location: '', capacity: 4 });

  useEffect(() => {
    if (!token) return;
    api
      .adminRooms(token)
      .then((res) => setRooms(res.items ?? []))
      .catch(() => setRooms([]));
  }, [token]);

  const saveRoom = async () => {
    if (!token || !form.name) return;
    await api.saveRoom(token, { ...form });
    const res = await api.adminRooms(token);
    setRooms(res.items ?? []);
    setForm({ name: '', location: '', capacity: 4 });
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Rooms & inventory</h1>
        <p className="text-sm text-black/60">Equipment lists, maintenance, and Day Pass capacity.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <h2 className="text-lg font-semibold">Add room</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            placeholder="Name"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            placeholder="Location"
            value={form.location}
            onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
          />
          <input
            className="rounded-2xl border border-black/10 px-4 py-2 text-sm"
            placeholder="Capacity"
            type="number"
            value={form.capacity}
            onChange={(event) => setForm((prev) => ({ ...prev, capacity: Number(event.target.value) }))}
          />
        </div>
        <button className="mt-4 rounded-full bg-black px-4 py-2 text-sm text-white" onClick={saveRoom}>
          Save room
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {rooms.map((room) => (
          <div key={room.id} className="rounded-3xl border border-black/10 bg-white p-6 shadow">
            <h2 className="text-xl font-semibold">{room.name}</h2>
            <p className="text-sm text-black/60">
              {room.location} · Capacity {room.capacity}
            </p>
            <p className="text-xs text-black/50">Day pass limit {room.dayPassLimit ?? '–'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
