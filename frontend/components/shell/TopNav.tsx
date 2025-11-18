'use client';

import { Command } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '../../context/auth-context';

export function TopNav() {
  const { user } = useAuth();
  return (
    <header className="flex items-center justify-between border-b border-black/5 bg-white/70 px-6 py-4 backdrop-blur">
      <div className="flex items-center gap-2">
        <Command className="h-5 w-5 text-rose-500" />
        <div>
          <p className="font-semibold">INFNTY Hub</p>
          <p className="text-xs text-black/60">Apple-minimal. Amazon-findable.</p>
        </div>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <button className="rounded-full border border-black/10 px-3 py-1 text-xs text-black/70">Cmd/Ctrl + K</button>
        <Link href="/member/profile" className="font-medium">
          {user ? user.name : 'Guest'}
        </Link>
      </div>
    </header>
  );
}
