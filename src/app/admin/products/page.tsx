/* eslint-disable @next/next/no-img-element */
'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  X,
  Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorBanner, SkeletonRow } from '@/components/ui/feedback';
import { ApiClientError } from '@/lib/api-client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { PageResponse, Product } from '@/models';
import { PRODUCT_CATEGORIES, productCategoryLabel } from '@/models';
import { productService, toastService } from '@/services';

const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  description: z.string().max(1000).optional(),
  price: z.coerce.number().positive('Price must be strictly positive'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  category: z.enum(['ELECTRONICS', 'FASHION', 'HOME_LIVING', 'BEAUTY', 'SPORTS', 'OTHER']),
});

type ProductFormValues = z.infer<typeof productSchema>;

function AdminProductsPageInner() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') ?? '';

  const [search, setSearch] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [appliedCategory, setAppliedCategory] = useState('');
  const [page, setPage] = useState(0);

  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'pdf' | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [existingPublicId, setExistingPublicId] = useState<string | null>(null);

  // The global search in the topbar lands here with `?search=`: re-sync the
  // filter whenever the query string changes (the page stays mounted).
  useEffect(() => {
    const next = searchParams.get('search') ?? '';
    setSearch(next);
    setAppliedSearch(next);
    setPage(0);
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
  });

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await productService.list({
        search: appliedSearch || undefined,
        category: appliedCategory || undefined,
        page,
        size: 10,
        sort: 'createdAt,desc',
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, appliedCategory, page]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const resetImageState = (imageUrl: string | null, publicId: string | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setExistingImageUrl(imageUrl);
    setExistingPublicId(publicId);
  };

  const openCreateDialog = () => {
    setEditingProduct(null);
    setFormError(null);
    resetImageState(null, null);
    reset({ name: '', description: '', price: 1000, stock: 10, category: 'OTHER' });
    setFormOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormError(null);
    resetImageState(product.imageUrl ?? null, product.imagePublicId ?? null);
    reset({
      name: product.name,
      description: product.description ?? '',
      price: product.price,
      stock: product.stock,
      category: product.category ?? 'OTHER',
    });
    setFormOpen(true);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image file must not exceed 5 MB.');
      return;
    }
    setFormError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    resetImageState(null, null);
  };

  const onSubmitProduct = async (values: ProductFormValues) => {
    setFormError(null);
    try {
      let imageUrl = existingImageUrl;
      let imagePublicId = existingPublicId;

      if (selectedFile) {
        const uploaded = await productService.uploadImage(selectedFile);
        imageUrl = uploaded.imageUrl;
        imagePublicId = uploaded.imagePublicId;
      }

      const payload = {
        ...values,
        imageUrl: imageUrl || null,
        imagePublicId: imagePublicId || null,
      };

      if (editingProduct) {
        await productService.update(editingProduct.id, payload);
        toastService.success(`Product "${values.name}" updated.`, 'Product updated');
      } else {
        await productService.create(payload);
        toastService.success(`Product "${values.name}" created.`, 'Product created');
      }
      setFormOpen(false);
      await fetchProducts();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to save product.';
      setFormError(msg);
      toastService.error(msg, 'Save failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const deletedName = deleteTarget.name;
      await productService.delete(deleteTarget.id);
      setDeleteTarget(null);
      toastService.success(`Product "${deletedName}" deleted.`, 'Product deleted');
      await fetchProducts();
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to delete product.';
      setError(msg);
      toastService.error(msg, 'Delete failed');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setExportError(null);
    setExportingFormat(format);
    try {
      await productService.exportFile(format, { search: appliedSearch || undefined });
      toastService.success(`Products ${format.toUpperCase()} export downloaded.`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Export failed.';
      setExportError(msg);
      toastService.error(msg, 'Export error');
    } finally {
      setExportingFormat(null);
    }
  };

  const activePreview = previewUrl ?? existingImageUrl;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Products</h1>
          <p className="mt-1 text-sm text-slate-600">Create, update, soft-delete, and export catalog items.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('xlsx')}
          >
            {exportingFormat === 'xlsx' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            {exportingFormat === 'xlsx' ? 'Exporting Excel...' : 'Export Excel'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exportingFormat !== null}
            onClick={() => void handleExport('pdf')}
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {exportingFormat === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            New Product
          </Button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setAppliedSearch(search.trim());
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search products by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filter by category"
          value={appliedCategory}
          onChange={(e) => {
            setPage(0);
            setAppliedCategory(e.target.value);
          }}
          className="w-auto min-w-44"
        >
          <option value="">All categories</option>
          {PRODUCT_CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </Select>
        <Button type="submit">Search</Button>
        {appliedSearch && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearch('');
              setAppliedSearch('');
              setPage(0);
            }}
          >
            Reset
          </Button>
        )}
      </form>

      {exportError && <ErrorBanner title="Export error" message={exportError} />}
      {error && <ErrorBanner message={error} onRetry={() => void fetchProducts()} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonRow key={idx} className="h-12" />
          ))}
        </div>
      ) : data && data.content.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Create your first product or adjust your search filter."
          action={<Button onClick={openCreateDialog}>New Product</Button>}
        />
      ) : (
        data && (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eceae4]">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-stone-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{product.name}</p>
                            {product.description && (
                              <p className="max-w-md truncate text-xs text-slate-500">{product.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{productCategoryLabel(product.category)}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant={product.stock === 0 ? 'danger' : product.stock <= 5 ? 'warning' : 'neutral'}>
                          {product.stock}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(product.updatedAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => openEditDialog(product)}>
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setDeleteTarget(product)}>
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              <span>
                Page {data.page + 1} of {Math.max(data.totalPages, 1)} ({data.totalElements} products)
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={data.first} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.last || data.totalPages === 0}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )
      )}

      <Dialog
        open={formOpen}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Create Product'}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSubmit(onSubmitProduct)} className="space-y-4">
          {formError && <ErrorBanner title="Validation error" message={formError} />}

          <div>
            <span className="block text-sm font-medium text-slate-700">Product image (Cloudinary)</span>
            <div className="mt-1.5 flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-[#eceae4]">
                {activePreview ? (
                  <>
                    <img src={activePreview} alt="Product preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={clearImage}
                      aria-label="Remove image"
                      className="absolute right-1 top-1 rounded-full bg-neutral-900/80 p-1 text-white hover:bg-neutral-900"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <ImagePlus className="h-6 w-6 text-stone-400" />
                )}
              </div>

              <div className="flex-1">
                <label
                  htmlFor="prod-image"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  {activePreview ? 'Replace image' : 'Choose image'}
                </label>
                <input
                  id="prod-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <p className="mt-1.5 text-xs text-slate-500">JPEG, PNG, WebP or GIF up to 5 MB.</p>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prod-name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <Input id="prod-name" className="mt-1" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              {...register('description')}
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-price" className="block text-sm font-medium text-slate-700">
                Price (XAF)
              </label>
              <Input id="prod-price" type="number" min="0.01" step="0.01" className="mt-1" {...register('price')} />
              {errors.price && <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>}
            </div>

            <div>
              <label htmlFor="prod-stock" className="block text-sm font-medium text-slate-700">
                Stock
              </label>
              <Input id="prod-stock" type="number" min="0" step="1" className="mt-1" {...register('stock')} />
              {errors.stock && <p className="mt-1 text-xs text-red-600">{errors.stock.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="prod-category" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <Select id="prod-category" className="mt-1" {...register('category')}>
              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </Select>
            {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingProduct ? 'Save changes' : 'Create product'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="Delete Product"
        onClose={() => setDeleteTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete <span className="font-semibold text-slate-900">{deleteTarget?.name}</span>?
            Existing order snapshots will remain intact.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Confirm delete'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<SkeletonRow className="h-96 rounded-xl" />}>
      <AdminProductsPageInner />
    </Suspense>
  );
}
