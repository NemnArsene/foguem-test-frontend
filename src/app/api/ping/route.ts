import { NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/session';

export async function GET() {
  try {
    const upstream = await fetch(`${getApiBaseUrl()}/api/v1/health`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!upstream.ok) {
      return NextResponse.json({ ok: false, status: upstream.status }, { status: 502 });
    }
    const payload = await upstream.json().catch(() => ({ status: 'UP' }));
    return NextResponse.json({ ok: true, upstream: payload }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, status: 'UNREACHABLE' }, { status: 502 });
  }
}
