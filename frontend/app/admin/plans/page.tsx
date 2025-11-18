'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/auth-context';

type Plan = { id: string; name: string; slug: string; monthlyPrice: number; hoursPerMonth?: number | null };

export default function AdminPlansPage() {
  const { token } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    if (!token) return;
    api
      .adminPlans(token)
      .then((res) => setPlans(res.items ?? []))
      .catch(() => setPlans([]));
  }, [token]);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Plans & pricing</h1>
        <p className="text-sm text-black/60">Manage subscriptions, bundles, Day Passes, and discount codes.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </div>
    </div>
  );
}

function PlanCard({ plan }: { plan: Plan }) {
  const { token } = useAuth();
  const [price, setPrice] = useState(plan.monthlyPrice);
  const [hours, setHours] = useState<number | null>(plan.hoursPerMonth ?? null);

  const save = async () => {
    if (!token) return;
    await api.savePlan(token, { id: plan.id, name: plan.name, slug: plan.slug, monthlyPrice: price, hoursPerMonth: hours });
  };

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4 shadow">
      <h2 className="text-lg font-semibold">{plan.name}</h2>
      <label className="mt-3 block text-xs uppercase text-black/50">
        Monthly price (€)
        <input
          className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          type="number"
          value={price}
          onChange={(event) => setPrice(Number(event.target.value))}
        />
      </label>
      <label className="mt-3 block text-xs uppercase text-black/50">
        Hours per month
        <input
          className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2 text-sm"
          type="number"
          value={hours ?? 0}
          onChange={(event) => setHours(Number(event.target.value))}
        />
      </label>
      <button className="mt-4 w-full rounded-full border border-black/10 py-2 text-sm" onClick={save}>
        Save changes
      </button>
    </div>
  );
}
