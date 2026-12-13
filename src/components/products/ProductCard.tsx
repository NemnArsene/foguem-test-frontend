/* eslint-disable @next/next/no-img-element */
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Check, Package } from 'lucide-react';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { productCategoryLabel, type Product } from '@/models';
import { toastService } from '@/services';

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem);
  const { user } = useSession();
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;
  const isAdmin = user?.role === 'ADMIN';

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, 1);
    setAdded(true);
    toastService.success(`Added "${product.name}" to your bag.`);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article
      className={cn(
        'group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-2xs transition-all hover:shadow-md',
        outOfStock && 'opacity-70',
      )}
    >
      <div>
        <Link
          href={`/products/${product.id}`}
          className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-[#eceae4]"
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1.5 text-stone-400">
              <Package className="h-8 w-8 stroke-[1.5]" />
              <span className="text-[11px] font-medium">No image</span>
            </div>
          )}
        </Link>

        <div className="mt-3.5 px-1">
          <div className="mb-1 flex items-center justify-between gap-2">
            <Badge variant="neutral">{productCategoryLabel(product.category)}</Badge>
          </div>
          <Link
            href={`/products/${product.id}`}
            className="line-clamp-1 text-[15px] font-semibold text-neutral-900 hover:underline"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-xs text-neutral-500">
            {product.description || 'Quality catalog item'}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between px-1 pb-0.5">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-bold text-neutral-900">{formatCurrency(product.price)}</span>
          <span className={cn('text-xs', outOfStock ? 'text-stone-400' : 'text-neutral-500')}>
            {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </span>
        </div>

        {!isAdmin && (
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            aria-label={outOfStock ? `${product.name} out of stock` : `Add ${product.name} to bag`}
            className={cn(
              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400',
              outOfStock
                ? 'cursor-not-allowed border border-stone-300 bg-transparent text-transparent'
                : added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-neutral-900 text-white hover:bg-neutral-800',
            )}
          >
            {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        )}
      </div>
    </article>
  );
}
