import type { ReactNode } from 'react';
import { BlockAdmin } from '@/components/auth/RouteGuard';

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <BlockAdmin>{children}</BlockAdmin>;
}
