'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { useAuth } from '../../context/auth-context';

export default function LoginPage() {
  const [email, setEmail] = useState('member@example.com');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState<string | undefined>();
  const router = useRouter();
  const { login } = useAuth();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const response = await api.login({ email, password });
      login(response.token, response.user);
      if (response.user.role === 'ADMIN' || response.user.role === 'SUPER_ADMIN') {
        router.push('/admin/overview');
      } else {
        router.push('/member/dashboard');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6">
      <div className="rounded-3xl border border-black/10 bg-white p-10 shadow-xl shadow-rose-500/5">
        <h1 className="text-3xl font-semibold">Welcome back</h1>
        <p className="text-sm text-black/60">Log in to manage your INFNTY Hub memberships and bookings.</p>
        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="text-sm font-medium">
            Email
            <input
              className="mt-1 w-full rounded-2xl border border-black/10 px-4 py-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
            />
          </label>
          <label className="text-sm font-medium">
            Password
            <input
              className="mt-1 w-full rounded-2xl border border-black/10 px-4 py-3"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
            />
          </label>
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <button className="rounded-full bg-black py-3 text-white" type="submit">
            Continue
          </button>
        </form>
      </div>
    </main>
  );
}
