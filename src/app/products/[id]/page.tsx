'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ShoppingCart, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import type { Product } from '@/types/api';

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
      const data = await apiFetch<Product>(`/products/${params.id}`);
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
    return <SkeletonRow className="h-72 rounded-xl" />;
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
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
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="space-y-6">
      <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to catalog
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>
            <p className="mt-1 text-xs text-slate-500">Added {formatDateTime(product.createdAt)}</p>
          </div>
          {outOfStock ? (
            <Badge variant="danger">Out of stock</Badge>
          ) : (
            <Badge variant="success">{product.stock} units available</Badge>
          )}
        </div>

        <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {product.description || 'No description available for this product.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Unit Price</span>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(product.price)}</p>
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
                />
              </div>
              <Button disabled={outOfStock} onClick={handleAddToCart}>
                {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                {added ? 'Added to cart' : 'Add to cart'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
