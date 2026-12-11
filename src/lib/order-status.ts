import type { BadgeVariant } from '@/components/ui/badge';

export const ORDER_STATUS_MAP: Record<number, { label: string; variant: BadgeVariant }> = {
  200: { label: 'Pending', variant: 'warning' },
  300: { label: 'Paid', variant: 'success' },
  400: { label: 'Cancelled', variant: 'danger' },
};

export function getOrderStatusMeta(code: number): { label: string; variant: BadgeVariant } {
  return ORDER_STATUS_MAP[code] ?? { label: 'Unknown', variant: 'neutral' };
}
