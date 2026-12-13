/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { OrderStatusBadge } from '@/components/orders/OrderStatusBadge';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { formatRegionLabel } from '@/lib/labels';
import { productCategoryLabel } from '@/models';
import { orderService, toastService } from '@/services';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const { items, updateQuantity, removeItem, clear } = useCartStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  if (sessionLoading) {
    return <SkeletonRow className="h-80 rounded-3xl" />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="No items to checkout"
        description="Add products to your cart before confirming an order."
        action={
          <Link href="/products">
            <Button className="rounded-full bg-neutral-900 hover:bg-neutral-800">Go to catalog</Button>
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
          quantity: Math.max(1, item.quantity),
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to cart
        </Link>
        <span className="text-xs text-neutral-500">Shop / Checkout</span>
      </div>

      {error && <ErrorBanner title="Order could not be placed" message={error} />}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left column: Cart review list */}
        <section className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex items-baseline justify-between border-b border-stone-100 pb-5">
            <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
              Shopping Cart<span className="text-[#f95738]">.</span>
            </h1>
            <span className="text-sm font-medium text-neutral-500">
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-100 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="py-3 pr-4">Product</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-center">Quantity</th>
                  <th className="px-3 py-3 text-right">Total Price</th>
                  <th className="py-3 pl-2 text-right">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => {
                  const maxQty = item.maxStock > 0 ? item.maxStock : undefined;
                  return (
                    <tr key={item.productId} className="align-middle">
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3.5">
                          <Link
                            href={`/products/${item.productId}`}
                            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eceae4]"
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-6 w-6 text-stone-400" />
                            )}
                          </Link>
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.productId}`}
                              className="block truncate font-semibold text-neutral-900 hover:underline"
                            >
                              {item.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-neutral-500">
                              Unit: {formatCurrency(item.price)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-4">
                        <Badge variant="neutral">
                          {productCategoryLabel(item.category ?? 'OTHER')}
                        </Badge>
                      </td>

                      <td className="px-3 py-4">
                        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1">
                          <button
                            type="button"
                            disabled={item.quantity <= 1 || submitting}
                            onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}
                            aria-label={`Decrease quantity for ${item.name}`}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-neutral-600 hover:bg-white hover:text-neutral-900 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-sm font-semibold text-neutral-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={(maxQty !== undefined && item.quantity >= maxQty) || submitting}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.name}`}
                            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-neutral-600 hover:bg-white hover:text-neutral-900 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-4 text-right font-semibold text-neutral-900">
                        {formatCurrency(item.price * item.quantity)}
                      </td>

                      <td className="py-4 pl-2 text-right">
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            removeItem(item.productId);
                            toastService.info(`Removed "${item.name}" from bag.`);
                          }}
                          aria-label={`Remove ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-stone-100 hover:text-neutral-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end border-t border-stone-100 pt-5">
            <div className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex items-center justify-between text-neutral-500">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-medium text-neutral-900">{formatCurrency(totalAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-neutral-500">
                <span>Region</span>
                <span className="font-medium text-neutral-900">
                  {user ? formatRegionLabel(user.region) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-lg font-bold text-neutral-900">
                <span>Total:</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right column: Account summary without payment fields */}
        <aside className="h-fit rounded-3xl border border-stone-200/90 bg-[#f6f5f1] p-6 shadow-2xs sm:p-7">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            You&apos;re almost there!
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Review your account information below before confirming your order.
          </p>

          {user && (
            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Customer Account
                </p>
                <div className="mt-3 space-y-2.5 text-sm">
                  <div className="flex items-center gap-2.5 text-neutral-800">
                    <UserIcon className="h-4 w-4 shrink-0 text-neutral-400" />
                    <span className="font-medium">{user.fullName}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-neutral-600">
                    <Mail className="h-4 w-4 shrink-0 text-neutral-400" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  {user.phone && (
                    <div className="flex items-center gap-2.5 text-neutral-600">
                      <Phone className="h-4 w-4 shrink-0 text-neutral-400" />
                      <span>{user.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5 text-neutral-600">
                    <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
                    <span>{formatRegionLabel(user.region)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-500">Initial status</span>
                  <OrderStatusBadge code={200} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="text-sm font-medium text-neutral-600">Order total</span>
                  <span className="text-lg font-bold text-neutral-900">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {user?.role === 'ADMIN' && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              Administrator accounts cannot place client orders. Sign in with a client account to submit.
            </p>
          )}

          <Button
            onClick={() => void handlePlaceOrder()}
            disabled={submitting || user?.role === 'ADMIN'}
            className="mt-6 h-12 w-full rounded-full bg-[#f95738] text-sm font-semibold text-white hover:bg-[#e1492c]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting order...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Confirm &amp; Place Order
              </>
            )}
          </Button>
        </aside>
      </div>
    </div>
  );
}
