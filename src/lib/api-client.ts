import type { ApiErrorPayload } from '@/types/api';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: ApiErrorPayload['details'];

  constructor(payload: Partial<ApiErrorPayload>, status: number) {
    super(payload.message || 'An unexpected error occurred.');
    this.name = 'ApiClientError';
    this.status = status;
    this.code = payload.code || 'INTERNAL_ERROR';
    this.details = payload.details || [];
  }
}

function redirectToLoginOnExpiredSession() {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname + window.location.search;
  if (window.location.pathname.startsWith('/login')) return;
  const params = new URLSearchParams({ expired: '1', redirect: current });
  window.location.href = `/login?${params.toString()}`;
}

function buildProxyUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const versionedPath = normalizedPath.startsWith('/v1/') ? normalizedPath : `/v1${normalizedPath}`;
  return `/api/proxy${versionedPath}`;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(buildProxyUrl(path), {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
    cache: 'no-store',
  });

  if (response.status === 401) {
    redirectToLoginOnExpiredSession();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiClientError(body ?? { message: response.statusText }, response.status);
  }

  return body as T;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const response = await fetch(buildProxyUrl(path), {
    method: 'POST',
    body: formData,
    cache: 'no-store',
  });

  if (response.status === 401) {
    redirectToLoginOnExpiredSession();
  }

  const contentType = response.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json') ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiClientError(body ?? { message: response.statusText }, response.status);
  }

  return body as T;
}

export async function apiDownload(path: string, fallbackFilename: string): Promise<void> {
  const response = await fetch(buildProxyUrl(path), {
    method: 'GET',
    cache: 'no-store',
  });

  if (response.status === 401) {
    redirectToLoginOnExpiredSession();
    throw new ApiClientError({ code: 'UNAUTHORIZED', message: 'Session expired.' }, 401);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiClientError(body ?? { message: 'Export failed.' }, response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
