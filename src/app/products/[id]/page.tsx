/* eslint-disable @next/next/no-img-element */
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ShoppingBag, Check, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import type { Product } from '@/models';
import { productService, toastService } from '@/services';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const addItem = useCartStore((state) => state.addItem);
  const { user } = useSession();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productService.getById(params.id);
      setProduct(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load product details.');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  if (loading) {
    return <SkeletonRow className="h-96 rounded-3xl" />;
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
          <ArrowLeft className="h-4 w-4" /> Back to catalog
        </Link>
        <ErrorBanner message={error ?? 'Product not found.'} onRetry={() => void loadProduct()} />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const isAdmin = user?.role === 'ADMIN';

  const handleAddToCart = () => {
    addItem(product, quantity);
    setAdded(true);
    toastService.success(`Added ${quantity} x "${product.name}" to your bag.`);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900">
          <ArrowLeft className="h-4 w-4" /> Back to catalog
        </Link>
        <span className="text-xs text-neutral-500">Shop / {product.name}</span>
      </div>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs lg:grid-cols-2 lg:p-8">
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#eceae4]">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-stone-400">
              <Package className="h-14 w-14 stroke-[1.3]" />
              <span className="text-xs font-medium">No product image</span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              {outOfStock ? (
                <Badge variant="danger">Out of stock</Badge>
              ) : (
                <Badge variant="success">{product.stock} in stock</Badge>
              )}
              <span className="text-xs text-neutral-400">Added {formatDateTime(product.createdAt)}</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900">{product.name}</h1>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-neutral-600">
              {product.description || 'No description available for this product.'}
            </p>
          </div>

          <div className="mt-8 border-t border-stone-100 pt-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-neutral-500">Unit Price</span>
                <p className="mt-1 text-3xl font-bold text-neutral-900">{formatCurrency(product.price)}</p>
              </div>

              {!isAdmin && (
                <div className="flex items-center gap-3">
                  <div className="w-24">
                    <Input
                      type="number"
                      min={1}
                      max={Math.max(1, product.stock)}
                      value={quantity}
                      disabled={outOfStock}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      aria-label="Quantity"
                      className="rounded-full text-center"
                    />
                  </div>
                  <Button
                    disabled={outOfStock}
                    onClick={handleAddToCart}
                    className="rounded-full bg-neutral-900 px-6 hover:bg-neutral-800"
                  >
                    {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                    {added ? 'Added to Bag' : 'Add to Bag'}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
