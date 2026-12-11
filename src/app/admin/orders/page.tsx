'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  FileSpreadsheet,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { OrderDetailDialog } from '@/components/orders/OrderDetailDialog';
import { CancelOrderDialog } from '@/components/orders/CancelOrderDialog';
import { apiDownload, apiFetch, ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { formatRegionLabel, REGIONS, REGION_LABELS } from '@/lib/labels';
import type { OrderSummary, PageResponse } from '@/types/api';

function AdminOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [status, setStatus] = useState(searchParams.get('status') ?? '');
  const [region, setRegion] = useState(searchParams.get('region') ?? '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') ?? '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') ?? '');
  const [minAmount, setMinAmount] = useState(searchParams.get('minAmount') ?? '');
  const [maxAmount, setMaxAmount] = useState(searchParams.get('maxAmount') ?? '');
  const [page, setPage] = useState(() => Number(searchParams.get('page') ?? '0') || 0);

  const [data, setData] = useState<PageResponse<OrderSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderSummary | null>(null);

  const buildApiParams = useCallback(
    (includePaging: boolean) => {
      const params = new URLSearchParams();
      const s = searchParams.get('search');
      const st = searchParams.get('status');
      const rg = searchParams.get('region');
      const df = searchParams.get('dateFrom');
      const dt = searchParams.get('dateTo');
      const minA = searchParams.get('minAmount');
      const maxA = searchParams.get('maxAmount');
      const pg = searchParams.get('page') ?? '0';

      if (s) params.set('search', s);
      if (st) params.set('status', st);
      if (rg) params.set('region', rg);
      if (df) params.set('dateFrom', `${df}T00:00:00Z`);
      if (dt) params.set('dateTo', `${dt}T23:59:59Z`);
      if (minA) params.set('minAmount', minA);
      if (maxA) params.set('maxAmount', maxA);
      params.set('sort', 'createdAt,desc');
      if (includePaging) {
        params.set('page', pg);
        params.set('size', '10');
      }
      return params;
    },
    [searchParams],
  );

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildApiParams(true);
      const res = await apiFetch<PageResponse<OrderSummary>>(`/orders?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [buildApiParams]);

  useEffect(() => {
    setSearch(searchParams.get('search') ?? '');
    setStatus(searchParams.get('status') ?? '');
    setRegion(searchParams.get('region') ?? '');
    setDateFrom(searchParams.get('dateFrom') ?? '');
    setDateTo(searchParams.get('dateTo') ?? '');
    setMinAmount(searchParams.get('minAmount') ?? '');
    setMaxAmount(searchParams.get('maxAmount') ?? '');
    setPage(Number(searchParams.get('page') ?? '0') || 0);
    void fetchOrders();
  }, [searchParams, fetchOrders]);

  const applyFilters = (nextPage = 0) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    if (region) params.set('region', region);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (minAmount) params.set('minAmount', minAmount);
    if (maxAmount) params.set('maxAmount', maxAmount);
    params.set('page', String(nextPage));
    router.push(`/admin/orders?${params.toString()}`);
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setRegion('');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
    router.push('/admin/orders');
  };

  const handleValidate = async (order: OrderSummary) => {
    setActionError(null);
    try {
      await apiFetch(`/orders/${order.id}/validate`, { method: 'PATCH' });
      await fetchOrders();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to validate order.');
    }
  };

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setActionError(null);
    try {
      const params = buildApiParams(false);
      params.set('format', format);
      await apiDownload(`/orders/export?${params.toString()}`, `orders-export.${format}`);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Orders</h1>
          <p className="mt-1 text-sm text-slate-600">Review, validate, cancel, and export customer orders.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void handleExport('xlsx')}>
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleExport('pdf')}>
            <FileText className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters(0);
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search order #, client, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
          <option value="">All statuses</option>
          <option value="200">Pending (200)</option>
          <option value="300">Paid (300)</option>
          <option value="400">Cancelled (400)</option>
        </Select>

        <Select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region filter">
          <option value="">All regions</option>
          {REGIONS.map((item) => (
            <option key={item} value={item}>
              {REGION_LABELS[item]}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            placeholder="Min XAF"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
          />
          <Input
            type="number"
            min="0"
            placeholder="Max XAF"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
          />
        </div>

        <Input
          type="date"
          aria-label="Date from"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <Input
          type="date"
          aria-label="Date to"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />

        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" className="flex-1">Apply filters</Button>
          <Button type="button" variant="outline" onClick={resetFilters}>Reset</Button>
        </div>
      </form>

      {actionError && <ErrorBanner title="Action failed" message={actionError} />}
      {error && <ErrorBanner message={error} onRetry={() => void fetchOrders()} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonRow key={idx} className="h-12" />
          ))}
        </div>
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="No orders match these filters"
          description="Try clearing or broadening your search filters."
          action={<Button variant="outline" onClick={resetFilters}>Reset filters</Button>}
        />
      ) : (
        data && (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Order No</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Created at</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-900">{order.orderNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{order.client.fullName}</p>
                        {order.client.email && (
                          <p className="text-xs text-slate-500">{order.client.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatRegionLabel(order.region)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(order.createdAt)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge code={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu
                          label={`Actions for ${order.orderNumber}`}
                          items={[
                            {
                              label: 'Validate',
                              hidden: order.status !== 200,
                              onClick: () => void handleValidate(order),
                            },
                            {
                              label: 'Cancel',
                              danger: true,
                              hidden: order.status === 400,
                              onClick: () => setCancelTarget(order),
                            },
                            {
                              label: 'View details',
                              onClick: () => setDetailOrderId(order.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              <span>
                Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} orders)
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={data.first} onClick={() => applyFilters(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.last || data.totalPages === 0}
                  onClick={() => applyFilters(page + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )
      )}

      <OrderDetailDialog
        orderId={detailOrderId}
        open={detailOrderId !== null}
        onClose={() => setDetailOrderId(null)}
      />

      <CancelOrderDialog
        orderId={cancelTarget?.id ?? null}
        orderNumber={cancelTarget?.orderNumber}
        open={cancelTarget !== null}
        isAdmin={true}
        onClose={() => setCancelTarget(null)}
        onCancelled={() => void fetchOrders()}
      />
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<SkeletonRow className="h-96 rounded-xl" />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
