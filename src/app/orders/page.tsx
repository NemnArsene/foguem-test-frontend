'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Eye, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { OrderDetailDialog } from '@/components/orders/OrderDetailDialog';
import { CancelOrderDialog } from '@/components/orders/CancelOrderDialog';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { OrderSummary, PageResponse } from '@/types/api';

function MyOrdersContent() {
  const searchParams = useSearchParams();
  const placedOrderNumber = searchParams.get('placed');

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<OrderSummary> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderSummary | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      params.set('page', String(page));
      params.set('size', '10');
      params.set('sort', 'createdAt,desc');
      const res = await apiFetch<PageResponse<OrderSummary>>(`/orders?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load your orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-600">Track order statuses and manage pending orders.</p>
        </div>

        <div className="w-48">
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All statuses</option>
            <option value="200">Pending</option>
            <option value="300">Paid</option>
            <option value="400">Cancelled</option>
          </Select>
        </div>
      </div>

      {placedOrderNumber && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          Order <span className="font-semibold">{placedOrderNumber}</span> has been placed successfully!
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={() => void fetchOrders()} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonRow key={idx} className="h-14" />
          ))}
        </div>
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="You have not placed any orders matching this filter."
          action={
            <Link href="/products">
              <Button>Browse products</Button>
            </Link>
          }
        />
      ) : (
        data && (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Order No</th>
                    <th className="px-4 py-3">Created at</th>
                    <th className="px-4 py-3 text-right">Total Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3 font-semibold text-slate-900">{order.orderNumber}</td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(order.createdAt)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge code={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => setDetailOrderId(order.id)}>
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          {order.status === 200 && (
                            <Button variant="danger" size="sm" onClick={() => setCancelTarget(order)}>
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          )}
                        </div>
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
                <Button variant="outline" size="sm" disabled={data.first} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.last || data.totalPages === 0}
                  onClick={() => setPage((p) => p + 1)}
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
        isAdmin={false}
        onClose={() => setCancelTarget(null)}
        onCancelled={() => void fetchOrders()}
      />
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<SkeletonRow className="h-72 rounded-xl" />}>
      <MyOrdersContent />
    </Suspense>
  );
}
