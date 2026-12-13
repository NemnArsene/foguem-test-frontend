'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Clock,
  Package,
  Percent,
  PieChart,
  ShoppingCart,
  Store,
  TrendingUp,
  TriangleAlert,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { DonutChart, DONUT_COLORS } from '@/components/dashboard/DonutChart';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { useAdmin } from '@/components/layout/AdminShell';
import { ErrorBanner } from '@/components/ui/feedback';
import { ApiClientError } from '@/lib/api-client';
import { formatCompact, formatCurrency, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Dashboard } from '@/models';
import { dashboardService } from '@/services';

type Metric = 'revenue' | 'orders';

function Panel({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-stone-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function KpiSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-44 animate-pulse rounded-2xl border border-stone-200/80 bg-white"
        />
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { range, setAlerts } = useAdmin();
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>('revenue');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resolved = await dashboardService.get(range ?? undefined);
      setData(resolved);
      setAlerts(resolved.alerts);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'The dashboard could not be loaded. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [range, setAlerts]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-56 animate-pulse rounded-lg bg-stone-200" />
          <div className="mt-2 h-4 w-72 animate-pulse rounded bg-stone-200" />
        </div>
        <KpiSkeleton />
        <div className="h-80 animate-pulse rounded-2xl border border-stone-200/80 bg-white" />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={() => void load()} />;
  }

  if (!data) return null;

  const spark = (metricKey: 'revenue' | 'orders') =>
    data.revenueSeries.map((point) => (metricKey === 'revenue' ? point.revenue : point.orders));

  const categoryTotal = data.salesByCategory.reduce((sum, item) => sum + item.value, 0);
  const regionTotal = data.customersByRegion.reduce((sum, item) => sum + item.value, 0);

  const today = new Date();
  const greeting =
    today.getHours() < 12
      ? 'Good morning'
      : today.getHours() < 18
        ? 'Good afternoon'
        : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f95738]">
            {greeting}, Admin
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            Dashboard overview
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            {data.period.label} · compared with the previous {data.period.days} days
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs text-stone-500 shadow-xs">
          <Activity className="h-4 w-4 text-[#f95738]" />
          <span>
            {data.alerts.pendingOrders} pending · {data.alerts.lowStockProducts} low stock
          </span>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {/* KPI header */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Revenue"
          value={formatCurrency(data.revenue.value)}
          changePct={data.revenue.changePct}
          icon={Wallet}
          series={spark('revenue')}
          variant="dark"
        />
        <KpiCard
          label="Total Orders"
          value={String(Math.round(data.orders.value))}
          changePct={data.orders.changePct}
          icon={ShoppingCart}
          series={spark('orders')}
        />
        <KpiCard
          label="New Customers"
          value={String(Math.round(data.newCustomers.value))}
          changePct={data.newCustomers.changePct}
          icon={UserPlus}
          series={spark('orders')}
          accent="#f59e0b"
        />
        <KpiCard
          label="Conversion Rate"
          value={`${data.conversionRate.value.toFixed(1)}%`}
          changePct={data.conversionRate.changePct}
          icon={Percent}
          series={spark('revenue')}
          accent="#141414"
        />
      </div>

      {/* Revenue overview + Sales by category */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Revenue Overview"
          subtitle={`Daily ${metric === 'revenue' ? 'revenue' : 'order volume'} for the selected period`}
          className="xl:col-span-2"
          action={
            <div className="flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
              {(['revenue', 'orders'] as Metric[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMetric(key)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors',
                    metric === key
                      ? 'bg-[#141414] text-white shadow-xs'
                      : 'text-stone-500 hover:text-neutral-900',
                  )}
                >
                  {key}
                </button>
              ))}
            </div>
          }
        >
          <RevenueChart points={data.revenueSeries} metric={metric} />
        </Panel>

        <Panel title="Sales by Category" subtitle="Revenue share per product category">
          {data.salesByCategory.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone-400">No paid orders yet.</p>
          ) : (
            <>
              <DonutChart
                segments={data.salesByCategory}
                centerValue={formatCompact(categoryTotal)}
                centerLabel="Total sales"
              />
              <ul className="mt-4 space-y-2">
                {data.salesByCategory.map((item, index) => (
                  <li key={item.key} className="flex items-center gap-2.5 text-sm">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: DONUT_COLORS[index % DONUT_COLORS.length] }}
                    />
                    <span className="min-w-0 flex-1 truncate text-stone-600">{item.label}</span>
                    <span className="font-semibold text-neutral-900">{item.sharePct}%</span>
                    <span className="w-20 text-right text-xs text-stone-400">
                      {formatCurrency(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      {/* Top products + Recent orders */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Top Selling Products"
          subtitle="Best performers of the period"
          className="xl:col-span-2"
        >
          {data.topProducts.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone-400">No sales in this period.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.topProducts.map((product, index) => (
                <li key={`${product.productId ?? product.name}`} className="flex items-center gap-3 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs font-bold text-stone-500">
                    {index + 1}
                  </span>
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-lg border border-stone-100 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f95738]/10 text-[#f95738]">
                      <Package className="h-4.5 w-4.5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900">{product.name}</p>
                    <p className="text-xs text-stone-400">{product.quantity} unit(s) sold</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-neutral-900">
                      {formatCurrency(product.revenue)}
                    </p>
                    {product.growthPct != null && (
                      <p
                        className={cn(
                          'text-xs font-semibold',
                          product.growthPct > 0
                            ? 'text-emerald-600'
                            : product.growthPct < 0
                              ? 'text-red-500'
                              : 'text-stone-400',
                        )}
                      >
                        {product.growthPct > 0 ? '+' : ''}
                        {product.growthPct.toFixed(1)}%
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent Orders" subtitle="Latest activity across the store">
          {data.recentOrders.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone-400">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.recentOrders.map((order) => (
                <li key={order.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141414] text-[11px] font-bold text-white">
                    {order.clientInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {order.clientName}
                    </p>
                    <p className="truncate text-xs text-stone-400">
                      {order.orderNumber} · {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-neutral-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <OrderStatusBadge code={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Customers by region + operational alerts */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Customers by Region"
          subtitle="Distribution of the customer base"
          className="xl:col-span-2"
        >
          {data.customersByRegion.length === 0 ? (
            <p className="py-10 text-center text-sm text-stone-400">No customers yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.customersByRegion.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <span className="w-28 shrink-0 truncate text-sm capitalize text-stone-600">
                    {item.label}
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <span
                      className="block h-full rounded-full bg-[#f95738]"
                      style={{
                        width: `${regionTotal > 0 ? Math.max((item.value / regionTotal) * 100, 2) : 0}%`,
                      }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-sm font-semibold text-neutral-900">
                    {Math.round(item.value)}
                  </span>
                  <span className="w-12 shrink-0 text-right text-xs text-stone-400">
                    {item.sharePct}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Needs attention" subtitle="Operational alerts">
          <ul className="space-y-3">
            <li className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3">
              <Clock className="h-4.5 w-4.5 shrink-0 text-amber-600" />
              <span className="flex-1 text-sm text-amber-900">
                {data.alerts.pendingOrders} order{data.alerts.pendingOrders === 1 ? '' : 's'} awaiting
                validation
              </span>
              <ArrowUpRight className="h-4 w-4 text-amber-600" />
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-3">
              <TriangleAlert className="h-4.5 w-4.5 shrink-0 text-[#f95738]" />
              <span className="flex-1 text-sm text-orange-900">
                {data.alerts.lowStockProducts} product{data.alerts.lowStockProducts === 1 ? '' : 's'}{' '}
                low in stock
              </span>
              <ArrowUpRight className="h-4 w-4 text-[#f95738]" />
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3">
              <Package className="h-4.5 w-4.5 shrink-0 text-red-600" />
              <span className="flex-1 text-sm text-red-900">
                {data.alerts.outOfStockProducts} product
                {data.alerts.outOfStockProducts === 1 ? '' : 's'} out of stock
              </span>
              <ArrowUpRight className="h-4 w-4 text-red-600" />
            </li>
          </ul>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-[#141414] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Store className="h-4 w-4 text-[#f95738]" />
              <div>
                <p className="text-xs font-semibold">Storefront</p>
                <p className="text-[11px] text-stone-400">Browse as your customers do</p>
              </div>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#f95738] hover:text-white"
            >
              Open
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Panel>
      </div>

      {/* Footer note mirroring the reference design */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 text-xs text-stone-400">
        <span className="inline-flex items-center gap-2">
          <TrendingUp className="h-3.5 w-3.5 text-[#f95738]" />
          Metrics refresh every time you change the period.
        </span>
        <span className="inline-flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <PieChart className="h-3.5 w-3.5" />{' '}
            {data.salesByCategory.length} categor{data.salesByCategory.length === 1 ? 'y' : 'ies'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> {Math.round(regionTotal)} customers
          </span>
        </span>
      </div>
    </div>
  );
}
