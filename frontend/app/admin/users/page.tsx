'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type User = {
  id: string;
  name: string;
  email: string;
  hourBalances: { hoursAvailable: number; source: string }[];
};

export default function AdminUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .adminUsers(token, query)
      .then((res) => setUsers(res.items ?? []))
      .catch(() => setUsers([]));
  }, [token, query]);

  const adjustHours = async (userId: string, hours: number) => {
    if (!token) return;
    await api.adminAdjustHours(token, userId, { hours, reason: 'Manual adjustment' });
    setMessage('Hours updated.');
    api.adminUsers(token, query).then((res) => setUsers(res.items ?? []));
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Members</h1>
          <p className="text-sm text-black/60">Search, add hours, impersonate, or disable accounts.</p>
        </div>
        <input
          className="rounded-full border border-black/10 px-4 py-2 text-sm"
          placeholder="Search name or email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </header>
      {message && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{message}</p>}
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <table className="w-full text-left text-sm">
          <thead className="text-black/60">
            <tr>
              <th className="py-2">Name</th>
              <th>Email</th>
              <th>Hours</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-black/5">
                <td className="py-3 font-medium">{user.name}</td>
                <td>{user.email}</td>
                <td>{user.hourBalances.reduce((acc, bal) => acc + bal.hoursAvailable, 0)}h</td>
                <td className="text-right">
                  <button className="rounded-full border border-black/10 px-3 py-1 text-xs" onClick={() => adjustHours(user.id, 2)}>
                    +2h goodwill
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
