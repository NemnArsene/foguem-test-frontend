/* eslint-disable @next/next/no-img-element */
'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ChevronLeft, ChevronRight, ArrowUpRight, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { ProductCard } from '@/components/products/ProductCard';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PRODUCT_CATEGORIES, productCategoryLabel, type PageResponse, type Product } from '@/models';
import { productService, toastService } from '@/services';

const PRICE_PRESETS = [
  { label: 'Under 50,000', min: '', max: '50000', barWidth: 'w-1/3' },
  { label: '50k to 150k', min: '50000', max: '150000', barWidth: 'w-3/4' },
  { label: '150k to 300k', min: '150000', max: '300000', barWidth: 'w-1/2' },
  { label: 'Over 300,000', min: '300000', max: '', barWidth: 'w-1/4' },
];

function ProductCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [categoryInput, setCategoryInput] = useState(searchParams.get('category') ?? '');
  const [minPriceInput, setMinPriceInput] = useState(searchParams.get('minPrice') ?? '');
  const [maxPriceInput, setMaxPriceInput] = useState(searchParams.get('maxPrice') ?? '');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') === 'true');
  const [sortInput, setSortInput] = useState(searchParams.get('sort') ?? 'createdAt,desc');
  const [page, setPage] = useState(() => Math.max(0, Number(searchParams.get('page') ?? '0') || 0));

  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sanitizeNonNegativePrice = (raw: string) => {
    if (!raw.trim()) return '';
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return '0';
    return raw.trim();
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await productService.list({
        search: searchParams.get('search') ?? undefined,
        category: searchParams.get('category') ?? undefined,
        minPrice: searchParams.get('minPrice') ?? undefined,
        maxPrice: searchParams.get('maxPrice') ?? undefined,
        inStock: searchParams.get('inStock') === 'true',
        sort: searchParams.get('sort') ?? 'createdAt,desc',
        page: Math.max(0, Number(searchParams.get('page') ?? '0') || 0),
        size: 9,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    setSearchInput(searchParams.get('search') ?? '');
    setCategoryInput(searchParams.get('category') ?? '');
    setMinPriceInput(searchParams.get('minPrice') ?? '');
    setMaxPriceInput(searchParams.get('maxPrice') ?? '');
    setInStockOnly(searchParams.get('inStock') === 'true');
    setSortInput(searchParams.get('sort') ?? 'createdAt,desc');
    setPage(Math.max(0, Number(searchParams.get('page') ?? '0') || 0));
    void fetchProducts();
  }, [searchParams, fetchProducts]);

  const applyFilters = (
    nextPage = 0,
    overrides?: {
      category?: string;
      minPrice?: string;
      maxPrice?: string;
      inStock?: boolean;
      sort?: string;
    },
  ) => {
    const params = new URLSearchParams();
    const categoryVal = overrides?.category !== undefined ? overrides.category : categoryInput;
    const minVal = sanitizeNonNegativePrice(
      overrides?.minPrice !== undefined ? overrides.minPrice : minPriceInput,
    );
    const maxVal = sanitizeNonNegativePrice(
      overrides?.maxPrice !== undefined ? overrides.maxPrice : maxPriceInput,
    );
    const stockVal = overrides?.inStock !== undefined ? overrides.inStock : inStockOnly;
    const sortVal = overrides?.sort !== undefined ? overrides.sort : sortInput;

    if (minVal && maxVal && Number(minVal) > Number(maxVal)) {
      toastService.error('Minimum price cannot be greater than maximum price.', 'Invalid price filter');
      return;
    }

    if (searchInput.trim()) params.set('search', searchInput.trim());
    if (categoryVal) params.set('category', categoryVal);
    if (minVal) params.set('minPrice', minVal);
    if (maxVal) params.set('maxPrice', maxVal);
    if (stockVal) params.set('inStock', 'true');
    params.set('sort', sortVal);
    params.set('page', String(Math.max(0, nextPage)));
    router.push(`/products?${params.toString()}`);
  };

  const resetFilters = () => {
    setSearchInput('');
    setCategoryInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setInStockOnly(false);
    setSortInput('createdAt,desc');
    router.push('/products');
  };

  const featuredProduct = data?.content.find((p) => p.stock > 0) ?? data?.content[0] ?? null;
  const activeCategoryLabel = categoryInput ? productCategoryLabel(categoryInput) : null;

  return (
    <div className="space-y-8">
      {/* Editorial Hero */}
      <section className="flex flex-col justify-between gap-6 border-b border-stone-200/80 pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-medium text-neutral-500">
            Shop / {activeCategoryLabel ?? 'All Products'}
          </p>
          <h1 className="mt-1 text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {activeCategoryLabel ?? 'Product Catalog'}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-neutral-600">
            Curated essentials for daily use, filtered by category, name, price range, and live stock availability.
          </p>
        </div>

        {featuredProduct && (
          <Link
            href={`/products/${featuredProduct.id}`}
            className="flex items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-3 pr-4 shadow-xs transition-shadow hover:shadow-md"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#eceae4]">
              {featuredProduct.imageUrl ? (
                <img
                  src={featuredProduct.imageUrl}
                  alt={featuredProduct.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Package className="h-6 w-6 text-stone-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-neutral-900">{featuredProduct.name}</p>
              <p className="text-xs text-neutral-500">{featuredProduct.stock} in stock</p>
              <p className="mt-0.5 text-sm font-bold text-neutral-900">{formatCurrency(featuredProduct.price)}</p>
            </div>
            <span className="ml-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f95738] text-white">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        )}
      </section>

      {/* Main Sidebar + Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* Left Filters Sidebar */}
        <aside className="h-fit rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900">Filters</h2>
            {(searchInput || categoryInput || minPriceInput || maxPriceInput || inStockOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
              >
                Clear all
              </button>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              applyFilters(0);
            }}
            className="mt-5 space-y-6"
          >
            {/* Category Filter */}
            <div>
              <span className="block text-xs font-medium text-neutral-500">Category</span>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryInput('');
                    applyFilters(0, { category: '' });
                  }}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    categoryInput === ''
                      ? 'bg-neutral-900 text-white'
                      : 'bg-stone-100 text-neutral-700 hover:bg-stone-200',
                  )}
                >
                  All
                </button>
                {PRODUCT_CATEGORIES.map((category) => {
                  const selected = categoryInput === category.value;
                  return (
                    <button
                      key={category.value}
                      type="button"
                      onClick={() => {
                        const nextCategory = selected ? '' : category.value;
                        setCategoryInput(nextCategory);
                        applyFilters(0, { category: nextCategory });
                      }}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                        selected
                          ? 'bg-neutral-900 text-white'
                          : 'bg-stone-100 text-neutral-700 hover:bg-stone-200',
                      )}
                    >
                      {category.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name Search */}
            <div>
              <label htmlFor="catalog-search" className="block text-xs font-medium text-neutral-500">
                Search by name
              </label>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                <Input
                  id="catalog-search"
                  placeholder="Laptop, monitor..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="rounded-xl border-stone-200 bg-stone-50/70 pl-9"
                />
              </div>
            </div>

            {/* Quick Price Presets + Exact Min/Max */}
            <div>
              <span className="block text-xs font-medium text-neutral-500">Price</span>
              <div className="mt-2.5 space-y-2">
                {PRICE_PRESETS.map((preset) => {
                  const active = minPriceInput === preset.min && maxPriceInput === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const nextMin = active ? '' : preset.min;
                        const nextMax = active ? '' : preset.max;
                        setMinPriceInput(nextMin);
                        setMaxPriceInput(nextMax);
                        applyFilters(0, { minPrice: nextMin, maxPrice: nextMax });
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition-colors',
                        active ? 'font-semibold text-neutral-900' : 'text-neutral-600 hover:text-neutral-900',
                      )}
                    >
                      <span className="shrink-0">{preset.label}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                        <span
                          className={cn(
                            'block h-full rounded-full transition-colors',
                            preset.barWidth,
                            active ? 'bg-neutral-900' : 'bg-stone-300',
                          )}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  min="0"
                  step="100"
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={minPriceInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val !== '' && Number(val) < 0) return;
                    setMinPriceInput(val);
                  }}
                  className="rounded-xl border-stone-200 bg-stone-50/70 text-xs"
                />
                <Input
                  type="number"
                  min="0"
                  step="100"
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={maxPriceInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val !== '' && Number(val) < 0) return;
                    setMaxPriceInput(val);
                  }}
                  className="rounded-xl border-stone-200 bg-stone-50/70 text-xs"
                />
              </div>
            </div>

            {/* Availability Toggle */}
            <div className="border-t border-stone-100 pt-4">
              <span className="block text-xs font-medium text-neutral-500">Availability</span>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-sm text-neutral-700">In stock only</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={inStockOnly}
                  aria-label="In stock only"
                  onClick={() => {
                    const next = !inStockOnly;
                    setInStockOnly(next);
                    applyFilters(0, { inStock: next });
                  }}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors',
                    inStockOnly ? 'bg-neutral-900' : 'bg-stone-300',
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform',
                      inStockOnly ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1 rounded-full bg-neutral-900 hover:bg-neutral-800">
                Apply
              </Button>
              <Button type="button" variant="outline" onClick={resetFilters} className="rounded-full">
                Reset
              </Button>
            </div>
          </form>
        </aside>

        {/* Right Product Grid Area */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-neutral-600">
              {data ? `${data.totalElements} products` : 'Loading products...'}
            </p>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-neutral-500">Sort by</span>
              <div className="w-48">
                <Select
                  aria-label="Sort products"
                  value={sortInput}
                  onChange={(e) => {
                    setSortInput(e.target.value);
                    applyFilters(0, { sort: e.target.value });
                  }}
                  className="rounded-full border-stone-200 bg-white text-xs font-medium"
                >
                  <option value="createdAt,desc">Featured (Newest)</option>
                  <option value="price,asc">Price: Low to High</option>
                  <option value="price,desc">Price: High to Low</option>
                  <option value="name,asc">Name: A to Z</option>
                </Select>
              </div>
            </div>
          </div>

          {error && <ErrorBanner message={error} onRetry={() => void fetchProducts()} />}

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonRow key={idx} className="h-64 rounded-2xl" />
              ))}
            </div>
          ) : data && data.content.length === 0 ? (
            <EmptyState
              title="No products found"
              description="Try adjusting your search query, price range, or availability filter."
              action={
                <Button variant="outline" onClick={resetFilters} className="rounded-full">
                  Clear filters
                </Button>
              }
            />
          ) : (
            data && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {data.content.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-stone-200/90 bg-white px-4 py-3 text-sm text-neutral-600">
                  <span>
                    Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} products)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={data.first}
                      onClick={() => applyFilters(page - 1)}
                      className="rounded-full"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={data.last || data.totalPages === 0}
                      onClick={() => applyFilters(page + 1)}
                      className="rounded-full"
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
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<SkeletonRow className="h-96 rounded-2xl" />}>
      <ProductCatalogContent />
    </Suspense>
  );
}
