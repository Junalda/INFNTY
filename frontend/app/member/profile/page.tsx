export default function MemberProfilePage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Profile & Security</h1>
        <p className="text-sm text-black/60">Update contact info, locale, notifications, and 2FA.</p>
      </header>
      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow">
        <form className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium">
            Full name
            <input className="mt-1 w-full rounded-2xl border border-black/10 px-4 py-3" defaultValue="Demo Member" />
          </label>
          <label className="text-sm font-medium">
            Language
            <select className="mt-1 w-full rounded-2xl border border-black/10 px-4 py-3" defaultValue="en">
              <option value="en">English</option>
              <option value="nl">Nederlands</option>
            </select>
          </label>
          <label className="text-sm font-medium md:col-span-2">
            Notification channels
            <div className="mt-2 flex flex-wrap gap-3 text-sm">
              {['Email', 'SMS', 'WhatsApp'].map((channel) => (
                <button key={channel} className="rounded-full border border-black/10 px-4 py-2" type="button">
                  {channel}
                </button>
              ))}
            </div>
          </label>
        </form>
      </div>
    </div>
  );
}
