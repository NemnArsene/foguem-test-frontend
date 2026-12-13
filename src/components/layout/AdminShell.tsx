'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Store,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import { useSession } from '@/hooks/useSession';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { OrderlyLogo } from '@/components/ui/OrderlyLogo';
import { cn } from '@/lib/utils';
import type {
  DashboardAlerts,
  DashboardRangeKey,
  OrderSummary,
  Product,
  UserSummary,
} from '@/models';
import { DASHBOARD_RANGE_OPTIONS, isDashboardRangeKey } from '@/models';
import { orderService, productService, userService } from '@/services';

interface AdminContextValue {
  /** `null` until the `?range=` query param has been resolved on mount. */
  range: DashboardRangeKey | null;
  setRange: (range: DashboardRangeKey) => void;
  alerts: DashboardAlerts | null;
  setAlerts: (alerts: DashboardAlerts | null) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

/** Shared state between the topbar (period picker, bell) and the dashboard page. */
export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminShell');
  }
  return ctx;
}

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  auth?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart, auth: 'ORDER:VIEW' },
  { href: '/admin/products', label: 'Products', icon: Package, auth: 'PRODUCT:VIEW' },
  { href: '/admin/users', label: 'Users', icon: Users, auth: 'USER:VIEW' },
];

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const { user, logout } = useSession();

  const hasAuth = (code: string) =>
    user?.authorizations ? user.authorizations.includes(code) : user?.role === 'ADMIN';

  return (
    <div className="flex h-full flex-col bg-[#141414] px-4 py-5">
      <Link
        href="/admin"
        onClick={onNavigate}
        className="flex items-center px-2"
      >
        <OrderlyLogo variant="dark" showAdminBadge />
      </Link>

      <p className="mt-7 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">
        Menu
      </p>

      <nav className="mt-2 flex flex-col gap-1">
        {NAV_ITEMS.filter((item) => !item.auth || hasAuth(item.auth)).map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-white/10 text-white'
                  : 'text-stone-400 hover:bg-white/5 hover:text-white',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-[#f95738]' : 'text-stone-500 group-hover:text-stone-300',
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 pt-6">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2 text-[#f95738]">
            <Store className="h-4 w-4" />
            <p className="text-xs font-semibold uppercase tracking-wider">Storefront</p>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
            See the catalog exactly as your customers do.
          </p>
          <Link
            href="/products"
            onClick={onNavigate}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#f95738]"
          >
            Open shop
            <TrendingUp className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-stone-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

interface SearchResults {
  orders: OrderSummary[];
  products: Product[];
  users: UserSummary[];
}

function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const [orders, products, users] = await Promise.all([
          orderService.list({ search: trimmed, size: 3, sort: 'createdAt,desc' }).catch(() => null),
          productService.list({ search: trimmed, size: 3, sort: 'name,asc' }).catch(() => null),
          userService.list({ search: trimmed, size: 3, sort: 'createdAt,desc' }).catch(() => null),
        ]);
        setResults({
          orders: orders?.content ?? [],
          products: products?.content ?? [],
          users: users?.content ?? [],
        });
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  const total = results
    ? results.orders.length + results.products.length + results.users.length
    : 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search for products, orders, customers..."
        aria-label="Global search"
        className="h-10 w-full rounded-lg border border-stone-200 bg-stone-50 pl-9 pr-3 text-sm text-neutral-900 placeholder:text-stone-400 focus:border-stone-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#f95738]/20"
      />

      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
          {loading && !results && (
            <p className="px-4 py-3 text-sm text-stone-500">Searching…</p>
          )}

          {!loading && results && total === 0 && (
            <p className="px-4 py-3 text-sm text-stone-500">
              No matches for “{query.trim()}”.
            </p>
          )}

          {results && results.orders.length > 0 && (
            <div className="border-b border-stone-100 py-1">
              <p className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Orders
              </p>
              {results.orders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => go(`/admin/orders?search=${encodeURIComponent(order.orderNumber)}`)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-stone-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-neutral-900">
                      {order.orderNumber}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      {order.client.fullName}
                    </span>
                  </span>
                  <OrderStatusBadge code={order.status} />
                </button>
              ))}
            </div>
          )}

          {results && results.products.length > 0 && (
            <div className="border-b border-stone-100 py-1">
              <p className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Products
              </p>
              {results.products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => go(`/admin/products?search=${encodeURIComponent(product.name)}`)}
                  className="block w-full truncate px-4 py-2 text-left text-sm text-neutral-900 hover:bg-stone-50"
                >
                  {product.name}
                </button>
              ))}
            </div>
          )}

          {results && results.users.length > 0 && (
            <div className="py-1">
              <p className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Customers
              </p>
              {results.users.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => go(`/admin/users/${user.id}`)}
                  className="block w-full truncate px-4 py-2 text-left text-sm text-neutral-900 hover:bg-stone-50"
                >
                  {user.fullName}
                  <span className="ml-2 text-xs text-stone-400">{user.email}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PeriodPicker({ range, onRangeChange }: { range: DashboardRangeKey | null; onRangeChange: (key: DashboardRangeKey) => void }) {
  return (
    <div className="relative hidden sm:block">
      <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
      <select
        aria-label="Dashboard period"
        value={range ?? '30d'}
        onChange={(event) => onRangeChange(event.target.value as DashboardRangeKey)}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-stone-200 bg-white pl-8 pr-8 text-sm font-medium text-neutral-800 shadow-xs hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#f95738]/25"
      >
        {DASHBOARD_RANGE_OPTIONS.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
    </div>
  );
}

function NotificationsBell() {
  const pathname = usePathname();
  const { alerts } = useAdmin();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const items = alerts
    ? [
      {
        icon: Clock,
        label: `${alerts.pendingOrders} order${alerts.pendingOrders === 1 ? '' : 's'} awaiting validation`,
        href: '/admin/orders?status=200',
      },
      {
        icon: TriangleAlert,
        label: `${alerts.lowStockProducts} product${alerts.lowStockProducts === 1 ? '' : 's'} low in stock`,
        href: '/admin/products',
      },
      {
        icon: Package,
        label: `${alerts.outOfStockProducts} product${alerts.outOfStockProducts === 1 ? '' : 's'} out of stock`,
        href: '/admin/products',
      },
    ]
    : [
      { icon: Clock, label: 'Orders awaiting validation', href: '/admin/orders?status=200' },
      { icon: TriangleAlert, label: 'Inventory alerts', href: '/admin/products' },
    ];

  const badge = alerts ? alerts.pendingOrders + alerts.lowStockProducts : 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
      >
        <Bell className="h-4 w-4" />
        {badge > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f95738] px-1 text-[10px] font-bold text-white">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-72 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-semibold text-neutral-900">Notifications</p>
            {alerts && (
              <span className="text-xs text-stone-400">live</span>
            )}
          </div>
          <ul className="py-1">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-stone-50"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#f95738]" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {alerts && pathname !== '/admin' && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="block border-t border-stone-100 px-4 py-2.5 text-xs font-semibold text-[#f95738] hover:bg-stone-50"
            >
              Open dashboard
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function UserChip() {
  const { user, loading, logout } = useSession();

  const initials = (user?.fullName ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <div className="flex items-center gap-2.5 border-l border-stone-200 pl-3">
      <div className="hidden text-right sm:block">
        <p className="text-xs font-semibold text-neutral-900">
          {loading ? '…' : user?.fullName ?? 'Administrator'}
        </p>
        <p className="text-[11px] text-stone-400">{user?.role ?? 'ADMIN'}</p>
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141414] text-xs font-bold text-white">
        {initials || 'AD'}
      </div>
      <button
        type="button"
        onClick={() => void logout()}
        aria-label="Sign out"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [range, setRangeState] = useState<DashboardRangeKey | null>(null);
  const [alerts, setAlerts] = useState<DashboardAlerts | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Resolve the period from the URL once, so the dashboard never fetches the
  // default window twice when `?range=` says otherwise.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get('range');
    setRangeState(isDashboardRangeKey(key) ? key : '30d');
  }, []);

  const setRange = useCallback(
    (next: DashboardRangeKey) => {
      setRangeState(next);
      if (pathname === '/admin') {
        router.replace(`/admin?range=${next}`);
      }
    },
    [pathname, router],
  );

  return (
    <AdminContext.Provider value={{ range, setRange, alerts, setAlerts }}>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 w-64 shadow-2xl">
            <SidebarContent pathname={pathname} onNavigate={() => setMobileNavOpen(false)} />
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#f3f1ed]/90 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <GlobalSearch />

            <div className="ml-auto flex items-center gap-2.5">
              {pathname === '/admin' && (
                <PeriodPicker range={range} onRangeChange={setRange} />
              )}
              <NotificationsBell />
              <UserChip />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </AdminContext.Provider>
  );
}
