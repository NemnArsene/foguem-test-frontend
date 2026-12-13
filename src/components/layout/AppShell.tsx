'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { AdminShell } from '@/components/layout/AdminShell';

const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000;

/**
 * Routes the page chrome: the admin section gets its own sidebar + topbar
 * shell, every other route keeps the storefront navbar and centered layout.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const pingApi = () => {
      void fetch('/api/ping', { cache: 'no-store' }).catch(() => undefined);
    };
    const intervalId = window.setInterval(pingApi, KEEP_ALIVE_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, []);

  if (pathname.startsWith('/admin')) {
    return <AdminShell>{children}</AdminShell>;
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
