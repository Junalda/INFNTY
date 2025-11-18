'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

const PLANS = [
  { slug: 'basic', name: 'Basic', hours: 8 },
  { slug: 'pro', name: 'Pro', hours: 20 },
  { slug: 'unlimited', name: 'Unlimited', hours: null },
  { slug: 'premium', name: 'Premium', hours: null }
];

type BalanceEntry = { hoursAvailable: number; source: string; expiresAt?: string };
type LedgerEntry = { id: string; delta: number; reason: string; createdAt: string; booking?: { id: string; room?: string; start?: string } | null };

type ProfileResponse = {
  balance: BalanceEntry[];
  subscription?: { subscription?: { plan?: { name: string }; status: string }; remainingHours: number };
};

export default function MemberBalancePage() {
  const { token } = useAuth();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);

  useEffect(() => {
    if (!token) return;
    api
      .profile(token)
      .then((res) => setProfile(res))
      .catch(() => setProfile(null));
    api
      .memberCredits(token)
      .then((res) => setLedger(res.items ?? []))
      .catch(() => setLedger([]));
  }, [token]);

  const changePlan = async (planSlug: string) => {
    if (!token) return;
    if (profile?.subscription?.subscription) {
      await api.changePlan(token, planSlug);
    } else {
      await api.startSubscription(token, planSlug);
    }
    setMessage(`Plan updated to ${planSlug}. New hours allocated.`);
    const refreshed = await api.profile(token);
    setProfile(refreshed);
  };

  const buyTopUp = async () => {
    if (!token) return;
    await api.checkout(token, { type: 'topup', amount: 1200, hours: 4, referenceId: 'topup_4h' });
    setMessage('Top-up checkout created. Hours post automatically once the payment webhook succeeds.');
  };

  const cancelSub = async () => {
    if (!token) return;
    await api.cancelSubscription(token, 'member_request');
    setMessage('Subscription cancelled at period end.');
    const refreshed = await api.profile(token);
    setProfile(refreshed);
  };

  const resumeSub = async () => {
    if (!token) return;
    await api.resumeSubscription(token);
    setMessage('Subscription resumed.');
    const refreshed = await api.profile(token);
    setProfile(refreshed);
  };

  const balances = profile?.balance ?? [];
  const subscriptionName = profile?.subscription?.subscription?.plan?.name ?? 'No plan';
  const remaining = profile?.subscription?.remainingHours ?? 0;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Balance & Payments</h1>
        <p className="text-sm text-black/60">Manage plan, rollover, top-ups, and VAT-compliant invoices.</p>
      </header>
      {message && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{message}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Balances</p>
          <p className="mt-2 text-4xl font-semibold">{remaining.toFixed(1)} h</p>
          <ul className="mt-4 space-y-3 text-sm">
            {balances.map((entry) => (
              <li key={entry.source + entry.hoursAvailable} className="flex items-center justify-between rounded-2xl bg-black/5 px-4 py-3">
                <span className="capitalize">{entry.source}</span>
                <span>{entry.hoursAvailable}h</span>
              </li>
            ))}
            {balances.length === 0 && <li className="rounded-2xl bg-black/5 px-4 py-3 text-black/60">No active credits.</li>}
          </ul>
        </div>
        <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
          <p className="text-sm text-black/60">Plan</p>
          <p className="mt-2 text-lg font-semibold">{subscriptionName}</p>
          <p className="text-xs uppercase text-black/50">Status: {profile?.subscription?.subscription?.status ?? 'none'}</p>
          <div className="mt-4 grid gap-2">
            {PLANS.map((plan) => (
              <button
                key={plan.slug}
                className={`rounded-2xl border px-4 py-2 text-left text-sm ${
                  subscriptionName.toLowerCase().includes(plan.name.toLowerCase()) ? 'border-black bg-black text-white' : 'border-black/10'
                }`}
                onClick={() => changePlan(plan.slug)}
              >
                <span className="font-medium">{plan.name}</span>
                <span className="block text-xs text-white/80">
                  {plan.hours ? `${plan.hours}h / month` : 'Unlimited studio access'}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <button className="rounded-full border border-black/10 px-4 py-2" onClick={cancelSub}>
              Cancel plan
            </button>
            <button className="rounded-full border border-black/10 px-4 py-2" onClick={resumeSub}>
              Resume plan
            </button>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <p className="text-sm text-black/60">Top up & invoices</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="rounded-full bg-black px-5 py-2 text-sm text-white" onClick={buyTopUp}>
            Buy 4h top-up (€12 mock)
          </button>
          <button className="rounded-full border border-black/10 px-5 py-2 text-sm">Download invoices</button>
        </div>
      </div>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <p className="text-sm font-semibold">Credit ledger</p>
        <p className="text-xs text-black/50">Transparent log of auto-allocations, top-ups, refunds, and admin overrides.</p>
        <div className="mt-4 max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-black/40">
              <tr>
                <th className="py-2">Date</th>
                <th>Reason</th>
                <th className="text-right">Δ hours</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((entry) => (
                <tr key={entry.id} className="border-t border-black/5">
                  <td className="py-2 text-xs text-black/60">
                    {new Date(entry.createdAt).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' })}
                  </td>
                  <td className="py-2">
                    {entry.reason}
                    {entry.booking?.room && (
                      <span className="block text-xs text-black/40">{entry.booking.room}</span>
                    )}
                  </td>
                  <td className={`py-2 text-right font-semibold ${entry.delta >= 0 ? 'text-green-600' : 'text-rose-600'}`}>
                    {entry.delta > 0 ? '+' : ''}
                    {entry.delta}h
                  </td>
                </tr>
              ))}
              {ledger.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-xs text-black/60">
                    No ledger entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
