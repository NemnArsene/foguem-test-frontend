'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingCart, Package, LogOut, ClipboardList, Shield } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { Button } from '@/components/ui/button';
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
      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
      pathname === href || (href !== '/' && pathname.startsWith(href))
        ? 'bg-slate-900 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/products" className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
            <Package className="h-5 w-5" />
            <span>Orderly</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/products" className={navLinkClass('/products')}>
              Catalog
            </Link>
            {user && user.role === 'CLIENT' && (
              <Link href="/orders" className={navLinkClass('/orders')}>
                <ClipboardList className="h-4 w-4" />
                My Orders
              </Link>
            )}
            {user && user.role === 'ADMIN' && (
              <>
                {hasAuth('PRODUCT:CREATE') && (
                  <Link href="/admin/products" className={navLinkClass('/admin/products')}>
                    <Shield className="h-3.5 w-3.5" />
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
                'relative inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50',
                pathname === '/cart' && 'border-slate-900 bg-slate-50 text-slate-900',
              )}
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-xs font-semibold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-slate-200" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900">{user.fullName}</p>
                <p className="text-[11px] text-slate-500">{user.role}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Register</Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
        <Link href="/products" className={navLinkClass('/products')}>
          Catalog
        </Link>
        {user && user.role === 'CLIENT' && (
          <Link href="/orders" className={navLinkClass('/orders')}>
            My Orders
          </Link>
        )}
        {user && user.role === 'ADMIN' && (
          <>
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
