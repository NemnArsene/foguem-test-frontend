import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SessionProvider } from '@/hooks/useSession';
import { CartHydrator } from '@/components/cart/CartHydrator';
import { Navbar } from '@/components/layout/Navbar';
import { Toaster } from '@/components/ui/toaster';
import './globals.css';

export const metadata: Metadata = {
  title: 'Orderly | Product Catalog & Order Management',
  description: 'Orderly product catalog and order management application.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      {/* suppressHydrationWarning: browser extensions (shortcuts, grammar tools)
          inject attributes on <body> before React hydrates. */}
      <body
        className="min-h-screen bg-[#f3f1ed] text-neutral-900 antialiased"
        suppressHydrationWarning
      >
        <SessionProvider>
          <CartHydrator />
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  );
}
