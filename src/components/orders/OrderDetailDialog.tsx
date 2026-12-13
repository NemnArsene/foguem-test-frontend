/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { formatCancellationReason, formatRegionLabel } from '@/lib/labels';
import { productCategoryLabel, type OrderDetail } from '@/models';
import { orderService } from '@/services';

export function OrderDetailDialog({
  orderId,
  open,
  onClose,
}: {
  orderId: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !orderId) return;
    let active = true;
    setLoading(true);
    setError(null);
    orderService
      .getById(orderId)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Unable to load order details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, orderId]);

  return (
    <Dialog open={open} title={order ? `Order ${order.orderNumber}` : 'Order Details'} onClose={onClose}>
      {loading && (
        <div className="space-y-3">
          <SkeletonRow />
          <SkeletonRow className="h-24" />
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      {!loading && !error && order && (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <div className="mt-1">
                <OrderStatusBadge code={order.status} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Created at</p>
              <p className="font-medium text-slate-900">{formatDateTime(order.createdAt)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3">
            <div>
              <p className="text-xs text-slate-500">Client</p>
              <p className="font-medium text-slate-900">{order.client.fullName}</p>
              {order.client.email && <p className="text-xs text-slate-500">{order.client.email}</p>}
            </div>
            <div>
              <p className="text-xs text-slate-500">Region</p>
              <p className="font-medium text-slate-900">{formatRegionLabel(order.region)}</p>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Items</h3>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Price</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eceae4]">
                            {item.productImageUrl ? (
                              <img
                                src={item.productImageUrl}
                                alt={item.productName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-4 w-4 text-stone-400" />
                            )}
                          </div>
                          <div>
                            <span className="block">{item.productName}</span>
                            {item.productCategory && (
                              <Badge variant="neutral" className="mt-1">
                                {productCategoryLabel(item.productCategory)}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-3 py-2 text-right text-slate-600">{item.quantity}</td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-900">
                        {formatCurrency(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50">
                  <tr>
                    <td colSpan={3} className="px-3 py-2 text-right font-semibold text-slate-900">
                      Total Amount
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {order.validatedAt && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              <p className="font-semibold">Validated</p>
              <p className="mt-0.5">
                {formatDateTime(order.validatedAt)} by {order.validatedBy ?? '-'}
              </p>
            </div>
          )}

          {order.cancelledAt && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <p className="font-semibold">
                Cancelled ({formatCancellationReason(order.cancellationReason)})
              </p>
              <p className="mt-0.5">
                {formatDateTime(order.cancelledAt)} by {order.cancelledBy ?? '-'}
              </p>
              {order.cancellationComment && (
                <p className="mt-1 italic">&ldquo;{order.cancellationComment}&rdquo;</p>
              )}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
