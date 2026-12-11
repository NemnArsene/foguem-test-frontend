import { NextResponse } from 'next/server';
import { buildCookieOptions, getApiBaseUrl } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const upstream = await fetch(`${getApiBaseUrl()}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await upstream.json().catch(() => ({ message: 'Invalid response from authentication server.' }));
    if (!upstream.ok) {
      return NextResponse.json(data, { status: upstream.status });
    }

    const response = NextResponse.json({ user: data.user }, { status: 200 });
    response.cookies.set({
      ...buildCookieOptions(data.expiresAt),
      value: data.accessToken,
    });
    return response;
  } catch {
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Authentication service is unavailable.' },
      { status: 502 },
    );
  }
}
