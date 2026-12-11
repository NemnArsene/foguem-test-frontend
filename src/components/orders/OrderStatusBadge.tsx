import { Badge } from '@/components/ui/badge';
import { getOrderStatusMeta } from '@/lib/order-status';

export function OrderStatusBadge({ code }: { code: number }) {
  const { label, variant } = getOrderStatusMeta(code);
  return <Badge variant={variant}>{label}</Badge>;
}
