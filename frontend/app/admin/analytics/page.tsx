'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type AnalyticsResponse = { bookingCounts: Array<{ roomId: string; _count: { _all: number } }>; revenue: Array<{ method: string; _sum: { amount: number } }> };

export default function AdminAnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .adminAnalytics(token)
      .then((res) => setData(res))
      .catch(() => setData(null));
  }, [token]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-black/60">Live KPIs for utilisation, revenue mix, and booking health.</p>
      </header>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Bookings per room</p>
          <ul className="mt-3 space-y-2 text-sm">
            {data?.bookingCounts?.map((row) => (
              <li key={row.roomId} className="flex justify-between rounded-2xl bg-black/5 px-4 py-2">
                <span>{row.roomId}</span>
                <span className="font-semibold">{row._count._all}</span>
              </li>
            ))}
            {!data?.bookingCounts?.length && <li className="rounded-2xl bg-black/5 px-4 py-2 text-black/60">No data</li>}
          </ul>
        </div>
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Revenue by method</p>
          <ul className="mt-3 space-y-2 text-sm">
            {data?.revenue?.map((row) => (
              <li key={row.method} className="flex justify-between rounded-2xl bg-black/5 px-4 py-2">
                <span>{row.method}</span>
                <span className="font-semibold">€{((row._sum.amount ?? 0) / 100).toFixed(2)}</span>
              </li>
            ))}
            {!data?.revenue?.length && <li className="rounded-2xl bg-black/5 px-4 py-2 text-black/60">Awaiting transactions</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}
