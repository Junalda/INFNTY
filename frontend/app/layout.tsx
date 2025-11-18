import './globals.css';
import type { Metadata } from 'next';
import { AuthProvider } from '../context/auth-context';

export const metadata: Metadata = {
  title: 'INFNTY Hub',
  description: 'Member + Admin portal foundation'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
