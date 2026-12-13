import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl, getServerToken, SESSION_COOKIE_NAME } from '@/lib/session';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handleProxy(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const joinedPath = path.join('/');
  const versionedPath =
    joinedPath === 'v1' || joinedPath.startsWith('v1/') ? joinedPath : `v1/${joinedPath}`;
  const targetUrl = new URL(`${getApiBaseUrl()}/api/${versionedPath}`);
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }
  const accept = request.headers.get('accept');
  if (accept) {
    headers.set('Accept', accept);
  }

  const token = await getServerToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    for (const headerName of ['content-type', 'content-disposition', 'x-request-id']) {
      const val = upstream.headers.get(headerName);
      if (val) {
        responseHeaders.set(headerName, val);
      }
    }

    const response = new NextResponse(upstream.status === 204 ? null : upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });

    if (upstream.status === 401) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }

    return response;
  } catch {
    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to reach Orderly API server.' },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}
