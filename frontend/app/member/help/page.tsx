export default function MemberHelpPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Help Center</h1>
        <p className="text-sm text-black/60">Search FAQs and reach studio support.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <input className="w-full rounded-2xl border border-black/10 px-4 py-3" placeholder="Search bookings, passes, rules" />
        <div className="mt-6 grid gap-3 text-sm">
          {['Cancellation policy', 'Day Pass limits', 'Peak hour surcharges'].map((topic) => (
            <div key={topic} className="rounded-2xl bg-black/5 px-4 py-3">
              <p className="font-medium">{topic}</p>
              <p className="text-xs text-black/60">Updated 2 days ago</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
