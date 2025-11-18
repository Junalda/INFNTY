export default function AdminFinancePage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Finance & invoicing</h1>
        <p className="text-sm text-black/60">Download CSV exports, issue refunds, and monitor failed payments.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <div className="flex flex-wrap gap-3">
          <button className="rounded-full border border-black/10 px-4 py-2 text-sm">Export bookings CSV</button>
          <button className="rounded-full border border-black/10 px-4 py-2 text-sm">Export payments CSV</button>
          <button className="rounded-full border border-black/10 px-4 py-2 text-sm">Issue refund</button>
        </div>
        <div className="mt-6 space-y-3 text-sm">
          {['Invoice INV-001 paid', 'Day Pass refund processed', 'Failed payment: card expired'].map((item) => (
            <div key={item} className="rounded-2xl border border-black/10 px-4 py-3">
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
