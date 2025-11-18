'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type Subscription = {
  id: string;
  status: string;
  periodEnd: string;
  plan?: { name: string };
  user?: { name: string };
};

export default function AdminSubscriptionsPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<Subscription[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .adminSubscriptions(token)
      .then((res) => setItems(res.items ?? []))
      .catch(() => setItems([]));
  }, [token]);

  const pauseSub = async (subscriptionId: string) => {
    if (!token) return;
    await api.adminUpdateSubscription(token, subscriptionId, { status: 'CANCELED' });
    setMessage('Subscription updated');
    const res = await api.adminSubscriptions(token);
    setItems(res.items ?? []);
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Subscriptions</h1>
        <p className="text-sm text-black/60">Manage plan changes, cancellations, and manual overrides.</p>
      </header>
      {message && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{message}</p>}
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <table className="w-full text-left text-sm">
          <thead className="text-black/60">
            <tr>
              <th className="py-2">Member</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Renews</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-black/5">
                <td className="py-3 font-medium">{item.user?.name ?? 'Member'}</td>
                <td>{item.plan?.name ?? '—'}</td>
                <td className="uppercase tracking-wide text-xs">{item.status}</td>
                <td>{item.periodEnd ? new Date(item.periodEnd).toLocaleDateString('nl-NL') : '—'}</td>
                <td className="text-right">
                  <button
                    className="rounded-full border border-black/10 px-3 py-1 text-xs"
                    onClick={() => pauseSub(item.id)}
                  >
                    Cancel cycle
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td className="py-4 text-center text-black/60" colSpan={5}>
                  No subscriptions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
