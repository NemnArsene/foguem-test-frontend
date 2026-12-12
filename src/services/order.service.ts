import { apiDownload, apiFetch } from '@/lib/api-client';
import type {
  CancelOrderPayload,
  OrderDetail,
  OrderQuery,
  OrderSummary,
  PageResponse,
  PlaceOrderPayload,
} from '@/models';

function buildQueryParams(query: OrderQuery, includePagination: boolean): string {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.status !== undefined && query.status !== '') {
    params.set('status', String(query.status));
  }
  if (query.region) params.set('region', query.region);
  if (query.dateFrom) params.set('dateFrom', query.dateFrom);
  if (query.dateTo) params.set('dateTo', query.dateTo);
  if (query.minAmount !== undefined && query.minAmount !== '') {
    params.set('minAmount', String(query.minAmount));
  }
  if (query.maxAmount !== undefined && query.maxAmount !== '') {
    params.set('maxAmount', String(query.maxAmount));
  }
  params.set('sort', query.sort ?? 'createdAt,desc');
  if (includePagination) {
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
  }
  return params.toString();
}

export const orderService = {
  placeOrder(payload: PlaceOrderPayload): Promise<OrderDetail> {
    return apiFetch<OrderDetail>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  list(query: OrderQuery = {}): Promise<PageResponse<OrderSummary>> {
    const qs = buildQueryParams(query, true);
    return apiFetch<PageResponse<OrderSummary>>(`/orders?${qs}`);
  },

  getById(id: string): Promise<OrderDetail> {
    return apiFetch<OrderDetail>(`/orders/${id}`);
  },

  validate(id: string): Promise<OrderDetail> {
    return apiFetch<OrderDetail>(`/orders/${id}/validate`, { method: 'PATCH' });
  },

  cancel(id: string, payload: CancelOrderPayload): Promise<OrderDetail> {
    return apiFetch<OrderDetail>(`/orders/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  exportFile(format: 'xlsx' | 'pdf', query: OrderQuery = {}): Promise<void> {
    const qs = buildQueryParams(query, false);
    const suffix = qs ? `&${qs}` : '';
    return apiDownload(`/orders/export?format=${format}${suffix}`, `orders-export.${format}`);
  },
};
