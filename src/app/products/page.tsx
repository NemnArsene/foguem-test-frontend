'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { ProductCard } from '@/components/products/ProductCard';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import type { PageResponse, Product } from '@/types/api';

function ProductCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [minPriceInput, setMinPriceInput] = useState(searchParams.get('minPrice') ?? '');
  const [maxPriceInput, setMaxPriceInput] = useState(searchParams.get('maxPrice') ?? '');
  const [sortInput, setSortInput] = useState(searchParams.get('sort') ?? 'createdAt,desc');
  const [page, setPage] = useState(() => Number(searchParams.get('page') ?? '0') || 0);

  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      const search = searchParams.get('search');
      const minPrice = searchParams.get('minPrice');
      const maxPrice = searchParams.get('maxPrice');
      const sort = searchParams.get('sort') ?? 'createdAt,desc';
      const currentPage = searchParams.get('page') ?? '0';

      if (search) params.set('search', search);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      params.set('sort', sort);
      params.set('page', currentPage);
      params.set('size', '9');

      const result = await apiFetch<PageResponse<Product>>(`/products?${params.toString()}`);
      setData(result);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    setSearchInput(searchParams.get('search') ?? '');
    setMinPriceInput(searchParams.get('minPrice') ?? '');
    setMaxPriceInput(searchParams.get('maxPrice') ?? '');
    setSortInput(searchParams.get('sort') ?? 'createdAt,desc');
    setPage(Number(searchParams.get('page') ?? '0') || 0);
    void fetchProducts();
  }, [searchParams, fetchProducts]);

  const applyFilters = (nextPage = 0, overrideSort?: string) => {
    const params = new URLSearchParams();
    if (searchInput.trim()) params.set('search', searchInput.trim());
    if (minPriceInput.trim()) params.set('minPrice', minPriceInput.trim());
    if (maxPriceInput.trim()) params.set('maxPrice', maxPriceInput.trim());
    params.set('sort', overrideSort ?? sortInput);
    params.set('page', String(nextPage));
    router.push(`/products?${params.toString()}`);
  };

  const resetFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSortInput('createdAt,desc');
    router.push('/products');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Product Catalog</h1>
        <p className="mt-1 text-sm text-slate-600">Browse available products and add items to your cart.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters(0);
        }}
        className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search by product name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9"
          />
        </div>
        <Input
          type="number"
          min="0"
          step="100"
          placeholder="Min price (XAF)"
          value={minPriceInput}
          onChange={(e) => setMinPriceInput(e.target.value)}
        />
        <Input
          type="number"
          min="0"
          step="100"
          placeholder="Max price (XAF)"
          value={maxPriceInput}
          onChange={(e) => setMaxPriceInput(e.target.value)}
        />
        <Select
          value={sortInput}
          onChange={(e) => {
            setSortInput(e.target.value);
            applyFilters(0, e.target.value);
          }}
        >
          <option value="createdAt,desc">Newest first</option>
          <option value="price,asc">Price: Low to High</option>
          <option value="price,desc">Price: High to Low</option>
          <option value="name,asc">Name: A to Z</option>
        </Select>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">Filter</Button>
          <Button type="button" variant="outline" onClick={resetFilters}>Reset</Button>
        </div>
      </form>

      {error && <ErrorBanner message={error} onRetry={() => void fetchProducts()} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonRow key={idx} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try adjusting your search query or price range."
          action={<Button variant="outline" onClick={resetFilters}>Clear filters</Button>}
        />
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.content.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              <span>
                Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} products)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.first}
                  onClick={() => applyFilters(page - 1)}
                >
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
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<SkeletonRow className="h-96 rounded-xl" />}>
      <ProductCatalogContent />
    </Suspense>
  );
}
