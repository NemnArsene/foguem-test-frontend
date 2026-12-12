import { apiDownload, apiFetch } from '@/lib/api-client';
import type {
  AuthorizationCatalogItem,
  PageResponse,
  UpdateUserPayload,
  UserDetail,
  UserQuery,
  UserSummary,
} from '@/models';

function buildQueryParams(query: UserQuery, includePagination: boolean): string {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.role) params.set('role', query.role);
  params.set('sort', query.sort ?? 'createdAt,desc');
  if (includePagination) {
    params.set('page', String(query.page ?? 0));
    params.set('size', String(query.size ?? 10));
  }
  return params.toString();
}

export const userService = {
  list(query: UserQuery = {}): Promise<PageResponse<UserSummary>> {
    const qs = buildQueryParams(query, true);
    return apiFetch<PageResponse<UserSummary>>(`/users?${qs}`);
  },

  getById(id: string): Promise<UserDetail> {
    return apiFetch<UserDetail>(`/users/${id}`);
  },

  update(id: string, payload: UpdateUserPayload): Promise<UserDetail> {
    return apiFetch<UserDetail>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete(id: string): Promise<void> {
    return apiFetch<void>(`/users/${id}`, { method: 'DELETE' });
  },

  listAuthorizations(): Promise<AuthorizationCatalogItem[]> {
    return apiFetch<AuthorizationCatalogItem[]>('/users/authorizations');
  },

  exportFile(format: 'xlsx' | 'pdf', query: UserQuery = {}): Promise<void> {
    const qs = buildQueryParams(query, false);
    const suffix = qs ? `&${qs}` : '';
    return apiDownload(`/users/export?format=${format}${suffix}`, `users-export.${format}`);
  },
};
