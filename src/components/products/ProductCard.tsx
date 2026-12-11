'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingCart, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { formatCurrency } from '@/lib/format';
import type { Product } from '@/types/api';

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((state) => state.addItem);
  const { user } = useSession();
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;
  const isAdmin = user?.role === 'ADMIN';

  const handleAdd = () => {
    addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Link href={`/products/${product.id}`} className="text-base font-semibold text-slate-900 hover:underline">
            {product.name}
          </Link>
          {outOfStock ? (
            <Badge variant="danger">Out of stock</Badge>
          ) : (
            <Badge variant="neutral">{product.stock} in stock</Badge>
          )}
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
          {product.description || 'No description provided.'}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-base font-bold text-slate-900">{formatCurrency(product.price)}</span>
        <div className="flex items-center gap-2">
          <Link href={`/products/${product.id}`}>
            <Button variant="outline" size="sm">Details</Button>
          </Link>
          {!isAdmin && (
            <Button size="sm" disabled={outOfStock} onClick={handleAdd}>
              {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
              {added ? 'Added' : 'Add'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
