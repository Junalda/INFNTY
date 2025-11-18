export default function AdminOverviewPage() {
  const tiles = [
    { label: 'Active members', value: '142', delta: '+12 this month' },
    { label: 'Utilisation', value: '78%', delta: 'Peak 16:00-00:00' },
    { label: 'MRR', value: '€24.5k', delta: '+6% vs last month' }
  ];
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold">Studio pulse</h1>
        <p className="text-sm text-black/60">Monitor members, bookings, revenue, and failed payments.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-3xl border border-black/10 bg-white p-6 shadow">
            <p className="text-sm text-black/60">{tile.label}</p>
            <p className="mt-2 text-3xl font-semibold">{tile.value}</p>
            <p className="text-xs text-black/50">{tile.delta}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
