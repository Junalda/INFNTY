'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type Affiliate = { id: string; code: string; referrals: Array<{ id: string }>; commissions: Array<{ id: string; amount: number }> };

export default function AdminAffiliatesPage() {
  const { token } = useAuth();
  const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!token) return;
    api
      .adminAffiliates(token)
      .then((res) => setAffiliates(res.items ?? []))
      .catch(() => setAffiliates([]));
  }, [token]);

  const createAffiliate = async () => {
    if (!token || !code) return;
    await api.linkAffiliate(token, code); // allow admin to reuse same endpoint for quick linking
    setCode('');
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Affiliates & Referrals</h1>
        <p className="text-sm text-black/60">Track referral codes, their downstream members, and earned commission.</p>
      </header>
      <section className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Link my account to code"
            className="flex-1 rounded-2xl border border-black/10 px-4 py-2"
          />
          <button className="rounded-full bg-black px-4 py-2 text-sm text-white" onClick={createAffiliate}>
            Link code
          </button>
        </div>
      </section>
      <section className="space-y-3">
        {affiliates.map((affiliate) => (
          <article key={affiliate.id} className="rounded-3xl border border-black/10 bg-white p-6 shadow">
            <div className="flex flex-wrap items-center justify-between">
              <div>
                <p className="text-lg font-semibold">{affiliate.code}</p>
                <p className="text-xs uppercase text-black/40">{affiliate.referrals.length} members referred</p>
              </div>
              <p className="text-sm font-semibold">
                €
                {(affiliate.commissions.reduce((sum, entry) => sum + Number(entry.amount ?? 0), 0)).toFixed(2)} earned
              </p>
            </div>
          </article>
        ))}
        {affiliates.length === 0 && (
          <p className="rounded-3xl border border-dashed border-black/10 bg-white p-6 text-sm text-black/60">
            No affiliates configured yet.
          </p>
        )}
      </section>
    </div>
  );
}
