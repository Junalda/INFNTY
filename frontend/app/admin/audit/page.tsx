export default function AdminAuditPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Audit log</h1>
        <p className="text-sm text-black/60">Track who did what, when, and from which IP.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <ol className="space-y-3 text-sm text-black/70">
          {[
            '16:12 — Admin Sarah added 4h credit to Demo Member',
            '16:20 — Studio Manager Noah blocked Studio B 18:00-22:00',
            '17:02 — Super Admin Mila updated cancellation policy'
          ].map((log) => (
            <li key={log} className="rounded-2xl bg-black/5 px-4 py-3">
              {log}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
