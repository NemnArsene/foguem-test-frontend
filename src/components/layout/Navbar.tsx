'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag, LogOut, ClipboardList, Shield } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { Button } from '@/components/ui/button';
import { OrderlyLogo } from '@/components/ui/OrderlyLogo';
import { cn } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useSession();
  const items = useCartStore((state) => state.items);
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const hasAuth = (code: string) =>
    user?.authorizations ? user.authorizations.includes(code) : user?.role === 'ADMIN';

  const navLinkClass = (href: string) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
      pathname === href || (href !== '/' && pathname.startsWith(href))
        ? 'bg-neutral-900 text-white'
        : 'bg-white/80 text-neutral-700 hover:bg-white hover:text-neutral-900 border border-stone-200/80',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#f3f1ed]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/products" className="flex items-center">
            <OrderlyLogo variant="light" />
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            <Link href="/products" className={navLinkClass('/products')}>
              Shop
            </Link>
            {user && user.role === 'CLIENT' && (
              <Link href="/orders" className={navLinkClass('/orders')}>
                <ClipboardList className="h-3.5 w-3.5" />
                My Orders
              </Link>
            )}
            {user && user.role === 'ADMIN' && (
              <>
                <Link
                  href="/admin"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                    pathname === '/admin'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-white/80 text-neutral-700 hover:bg-white hover:text-neutral-900 border border-stone-200/80',
                  )}
                >
                  <Shield className="h-3.5 w-3.5" />
                  Dashboard
                </Link>
                {hasAuth('PRODUCT:CREATE') && (
                  <Link href="/admin/products" className={navLinkClass('/admin/products')}>
                    Admin Products
                  </Link>
                )}
                {hasAuth('ORDER:VIEW') && (
                  <Link href="/admin/orders" className={navLinkClass('/admin/orders')}>
                    Admin Orders
                  </Link>
                )}
                {hasAuth('USER:VIEW') && (
                  <Link href="/admin/users" className={navLinkClass('/admin/users')}>
                    Admin Users
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {(!user || user.role === 'CLIENT') && (
            <Link
              href="/cart"
              className={cn(
                'inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-800 shadow-2xs transition-colors hover:border-neutral-300',
                pathname === '/cart' && 'border-neutral-900',
              )}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-xs font-semibold text-white">
                {cartCount}
              </span>
            </Link>
          )}

          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-full bg-stone-200" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-neutral-900">{user.fullName}</p>
                <p className="text-[11px] text-neutral-500">{user.role}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void logout()} className="rounded-full">
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="rounded-full">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="rounded-full bg-neutral-900 hover:bg-neutral-800">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-stone-200/70 px-4 py-2 md:hidden">
        <Link href="/products" className={navLinkClass('/products')}>
          Shop
        </Link>
        {user && user.role === 'CLIENT' && (
          <Link href="/orders" className={navLinkClass('/orders')}>
            My Orders
          </Link>
        )}
        {user && user.role === 'ADMIN' && (
          <>
            <Link
              href="/admin"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                pathname === '/admin'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-white/80 text-neutral-700 hover:bg-white hover:text-neutral-900 border border-stone-200/80',
              )}
            >
              Dashboard
            </Link>
            <Link href="/admin/products" className={navLinkClass('/admin/products')}>
              Products
            </Link>
            <Link href="/admin/orders" className={navLinkClass('/admin/orders')}>
              Orders
            </Link>
            <Link href="/admin/users" className={navLinkClass('/admin/users')}>
              Users
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
