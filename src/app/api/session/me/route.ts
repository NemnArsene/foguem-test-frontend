import { NextResponse } from 'next/server';
import { getApiBaseUrl, getServerToken, isJwtExpired, SESSION_COOKIE_NAME } from '@/lib/session';

export async function GET() {
  const token = await getServerToken();
  if (!token || isJwtExpired(token)) {
    const response = NextResponse.json({ user: null }, { status: 200 });
    if (token) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  try {
    const upstream = await fetch(`${getApiBaseUrl()}/api/v1/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (!upstream.ok) {
      const response = NextResponse.json({ user: null }, { status: 200 });
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }

    const user = await upstream.json();
    return NextResponse.json({ user }, { status: 200 });
  } catch {
    return NextResponse.json({ user: null }, { status: 502 });
  }
}
