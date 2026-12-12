'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/hooks/useSession';
import { SkeletonRow } from '@/components/ui/feedback';

interface RouteGuardProps {
  children: ReactNode;
}

/**
 * Role comes from `GET /api/session/me`, which forwards the cookie to the
 * Spring backend: the JWT signature is verified there, so the value can not be
 * forged from the browser. The middleware only does a cheap pre-check.
 */
export function RequireAdmin({ children }: RouteGuardProps) {
  const { user, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = !loading && user?.role === 'ADMIN';

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== 'ADMIN') {
      router.replace('/products');
    }
  }, [loading, user, pathname, router]);

  if (!allowed) {
    return <SkeletonRow className="h-96 rounded-xl" />;
  }

  return <>{children}</>;
}

interface BlockAdminProps extends RouteGuardProps {
  /** Where an ADMIN landing on a client-only page is sent back to. */
  fallback?: string;
}

/** Keeps ADMIN accounts out of the client-facing pages. */
export function BlockAdmin({ children, fallback = '/admin/orders' }: BlockAdminProps) {
  const { user, loading } = useSession();
  const router = useRouter();
  const blocked = !loading && user?.role === 'ADMIN';

  useEffect(() => {
    if (!loading && user?.role === 'ADMIN') {
      router.replace(fallback);
    }
  }, [loading, user, fallback, router]);

  if (blocked) {
    return <SkeletonRow className="h-96 rounded-xl" />;
  }

  return <>{children}</>;
}
