'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { formatRegionLabel } from '@/lib/labels';
import { orderService, toastService } from '@/services';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const { items, clear } = useCartStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (sessionLoading) {
    return <SkeletonRow className="h-64 rounded-xl" />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="No items to checkout"
        description="Add products to your cart before confirming an order."
        action={
          <Link href="/products">
            <Button>Go to catalog</Button>
          </Link>
        }
      />
    );
  }

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const order = await orderService.placeOrder({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });
      clear();
      toastService.success(
        `Order ${order.orderNumber} has been placed successfully!`,
        'Order confirmed',
      );
      router.push(`/orders?placed=${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to place order.';
      setError(msg);
      toastService.error(msg, 'Order failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </Link>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-600">Confirm your order details and submit.</p>
      </div>

      {error && <ErrorBanner title="Order could not be placed" message={error} />}

      {user && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Customer Details</h2>
          <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <div>
              <span className="text-slate-500">Name:</span>{' '}
              <span className="font-medium text-slate-900">{user.fullName}</span>
            </div>
            <div>
              <span className="text-slate-500">Email:</span>{' '}
              <span className="font-medium text-slate-900">{user.email}</span>
            </div>
            <div>
              <span className="text-slate-500">Region:</span>{' '}
              <span className="font-medium text-slate-900">{formatRegionLabel(user.region)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3 text-right">Unit Price</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.productId}>
                <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                <td className="px-4 py-3 text-right text-slate-600">{formatCurrency(item.price)}</td>
                <td className="px-4 py-3 text-right text-slate-600">{item.quantity}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {formatCurrency(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50">
            <tr>
              <td colSpan={3} className="px-4 py-3 text-right font-semibold text-slate-900">
                Total Amount
              </td>
              <td className="px-4 py-3 text-right text-base font-bold text-slate-900">
                {formatCurrency(totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex justify-end">
        <Button onClick={() => void handlePlaceOrder()} disabled={submitting || user?.role === 'ADMIN'}>
          <CheckCircle2 className="h-4 w-4" />
          {submitting ? 'Submitting order...' : 'Confirm & Place Order'}
        </Button>
      </div>
    </div>
  );
}
