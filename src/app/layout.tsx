import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SessionProvider } from '@/hooks/useSession';
import { Navbar } from '@/components/layout/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Orderly | Product Catalog & Order Management',
  description: 'Orderly product catalog and order management application.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <SessionProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
        </SessionProvider>
      </body>
    </html>
  );
}
