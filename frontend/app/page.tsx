import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-6 text-center">
      <p className="rounded-full border border-black/10 px-4 py-1 text-xs uppercase tracking-[0.2em] text-black/60">
        Sprint 1 foundation
      </p>
      <h1 className="text-4xl font-semibold">INFNTY Hub Dashboard</h1>
      <p className="max-w-2xl text-lg text-black/70">
        Explore the Member and Admin portals built with an Apple-minimal UI and Amazon-style findability. Start by
        logging in as a demo user.
      </p>
      <div className="flex gap-4">
        <Link className="rounded-full bg-black px-6 py-3 text-white" href="/login">
          Go to Login
        </Link>
        <Link className="rounded-full border border-black px-6 py-3" href="/member/dashboard">
          View Member Shell
        </Link>
      </div>
    </main>
  );
}
