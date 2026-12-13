/* eslint-disable @next/next/no-img-element */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, ShoppingBag, ArrowRight, Minus, Plus, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/feedback';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { formatCurrency } from '@/lib/format';
import { productCategoryLabel } from '@/models';
import { toastService } from '@/services';

export default function CartPage() {
  const router = useRouter();
  const { user } = useSession();
  const { items, updateQuantity, removeItem, clear } = useCartStore();

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = () => {
    if (!user) {
      router.push('/login?redirect=/checkout');
      return;
    }
    router.push('/checkout');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Shopping Cart</h1>
          <p className="mt-1 text-sm text-neutral-600">Review your items before placing an order.</p>
        </div>
        {items.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => {
              clear();
              toastService.info('Shopping bag cleared.');
            }}
          >
            Clear cart
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Browse the catalog to add products to your cart."
          action={
            <Link href="/products">
              <Button className="rounded-full bg-neutral-900 hover:bg-neutral-800">
                <ShoppingBag className="h-4 w-4" />
                Browse catalog
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-2xs lg:col-span-2">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => {
                  const maxQty = item.maxStock > 0 ? item.maxStock : undefined;
                  return (
                    <tr key={item.productId} className="hover:bg-stone-50/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/products/${item.productId}`}
                            className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#eceae4]"
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-stone-400" />
                            )}
                          </Link>
                          <div className="min-w-0">
                            <Link
                              href={`/products/${item.productId}`}
                              className="block font-semibold text-neutral-900 hover:underline"
                            >
                              {item.name}
                            </Link>
                            {item.category && (
                              <Badge variant="neutral" className="mt-1">
                                {productCategoryLabel(item.category)}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-neutral-600">{formatCurrency(item.price)}</td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-1.5 py-1">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.productId, Math.max(1, item.quantity - 1))}
                            aria-label={`Decrease quantity for ${item.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-white hover:text-neutral-900 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <Input
                            type="number"
                            min={1}
                            max={maxQty}
                            value={item.quantity}
                            onChange={(e) => {
                              const parsed = Number.parseInt(e.target.value, 10);
                              const safe = Number.isNaN(parsed) ? 1 : Math.max(1, parsed);
                              updateQuantity(item.productId, safe);
                            }}
                            className="h-7 w-14 border-0 bg-transparent px-1 text-center text-sm font-medium shadow-none focus-visible:ring-0"
                            aria-label={`Quantity for ${item.name}`}
                          />
                          <button
                            type="button"
                            disabled={maxQty !== undefined && item.quantity >= maxQty}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-neutral-600 transition-colors hover:bg-white hover:text-neutral-900 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-neutral-900">
                        {formatCurrency(item.price * item.quantity)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            removeItem(item.productId);
                            toastService.info(`Removed "${item.name}" from bag.`);
                          }}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="h-fit rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-semibold text-neutral-900">Order Summary</h2>
            <div className="mt-4 space-y-2.5 border-t border-stone-100 pt-4 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Items</span>
                <span className="font-medium text-neutral-900">{totalItems}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-neutral-900">
                <span>Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>
            <Button
              onClick={handleCheckout}
              className="mt-6 w-full rounded-full bg-neutral-900 hover:bg-neutral-800"
            >
              {user ? 'Proceed to checkout' : 'Sign in to place order'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
