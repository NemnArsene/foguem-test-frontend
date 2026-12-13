import { apiDownload, apiFetch, apiUpload } from '@/lib/api-client';
import type {
  PageResponse,
  Product,
  ProductImageUploadResponse,
  ProductPayload,
  ProductQuery,
} from '@/models';

function buildQueryParams(query: ProductQuery, includePagination: boolean): string {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.minPrice !== undefined && query.minPrice !== '') {
    params.set('minPrice', String(query.minPrice));
  }
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    params.set('maxPrice', String(query.maxPrice));
  }
  if (query.inStock) params.set('inStock', 'true');
  if (query.category) params.set('category', query.category);
  if (query.sort) params.set('sort', query.sort);
  if (includePagination) {
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 12));
  }
  return params.toString();
}

export const productService = {
  list(query: ProductQuery = {}): Promise<PageResponse<Product>> {
    const qs = buildQueryParams(query, true);
    return apiFetch<PageResponse<Product>>(`/products?${qs}`);
  },

  getById(id: string): Promise<Product> {
    return apiFetch<Product>(`/products/${id}`);
  },

  uploadImage(file: File): Promise<ProductImageUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiUpload<ProductImageUploadResponse>('/products/upload-image', formData);
  },

  create(payload: ProductPayload): Promise<Product> {
    return apiFetch<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: ProductPayload): Promise<Product> {
    return apiFetch<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<void> {
    return apiFetch<void>(`/products/${id}`, { method: 'DELETE' });
  },

  exportFile(format: 'xlsx' | 'pdf', query: ProductQuery = {}): Promise<void> {
    const qs = buildQueryParams(query, false);
    const suffix = qs ? `&${qs}` : '';
    return apiDownload(`/products/export?format=${format}${suffix}`, `products-export.${format}`);
  },
};
