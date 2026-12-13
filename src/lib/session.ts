import { cookies } from 'next/headers';
import type { UserRole } from '@/types/api';

export const SESSION_COOKIE_NAME = 'orderly_token';

export function getApiBaseUrl(): string {
  return (process.env.API_BASE_URL || 'http://localhost:8080')
    .replace(/\/+$/, '')
    .replace(/\/api(?:\/v1)?$/, '');
}

export function buildCookieOptions(expiresAtIso?: string) {
  let maxAge = 60 * 60 * 2;
  if (expiresAtIso) {
    const diffSeconds = Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000);
    if (diffSeconds > 0) {
      maxAge = diffSeconds;
    }
  }
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

export async function getServerToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export function decodeJwtPayload(token: string): { sub?: string; role?: UserRole; exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = Buffer.from(padded, 'base64').toString('utf8');
    return JSON.parse(json) as { sub?: string; role?: UserRole; exp?: number };
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') {
    return true;
  }
  return payload.exp * 1000 <= Date.now();
}
