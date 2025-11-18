'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const memberLinks = [
  { href: '/member/dashboard', label: 'Dashboard' },
  { href: '/member/bookings', label: 'Bookings' },
  { href: '/member/events', label: 'Events & Jams' },
  { href: '/member/balance', label: 'Balance & Payments' },
  { href: '/member/profile', label: 'Profile' },
  { href: '/member/help', label: 'Help Center' }
];

const adminLinks = [
  { href: '/admin/overview', label: 'Overview' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/rooms', label: 'Rooms & Inventory' },
  { href: '/admin/plans', label: 'Plans & Pricing' },
  { href: '/admin/subscriptions', label: 'Subscriptions' },
  { href: '/admin/events', label: 'Events' },
  { href: '/admin/finance', label: 'Finance' },
  { href: '/admin/affiliates', label: 'Affiliates' },
  { href: '/admin/analytics', label: 'Analytics' },
  { href: '/admin/audit', label: 'Audit Log' }
];

export function Sidebar({ variant = 'member' }: { variant?: 'member' | 'admin' }) {
  const pathname = usePathname();
  const links = variant === 'member' ? memberLinks : adminLinks;

  return (
    <aside className="w-64 border-r border-black/5 bg-white/80 px-4 py-6">
      <nav className="flex flex-col gap-1 text-sm">
        {links.map((link) => {
          const active = pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-xl px-4 py-2 transition ${
                active ? 'bg-black text-white shadow-sm' : 'hover:bg-black/5'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
