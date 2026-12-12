import type { ReactNode } from 'react';
import { BlockAdmin } from '@/components/auth/RouteGuard';

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return <BlockAdmin>{children}</BlockAdmin>;
}
