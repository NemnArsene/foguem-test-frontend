export interface DashboardPeriod {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  days: number;
  label: string;
}

export interface KpiValue {
  value: number;
  previous: number;
  /** Relative change in percent, null when the previous window was empty. */
  changePct: number | null;
}

export interface RevenuePoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface ShareItem {
  key: string;
  label: string;
  value: number;
  sharePct: number;
}

export interface TopProduct {
  productId: string | null;
  name: string;
  imageUrl: string | null;
  quantity: number;
  revenue: number;
  growthPct: number | null;
}

export interface RecentOrder {
  id: string;
  orderNumber: string;
  clientName: string;
  clientInitials: string;
  totalAmount: number;
  status: number;
  statusLabel: string;
  createdAt: string;
}

export interface DashboardAlerts {
  pendingOrders: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}

export interface Dashboard {
  period: DashboardPeriod;
  revenue: KpiValue;
  orders: KpiValue;
  newCustomers: KpiValue;
  conversionRate: KpiValue;
  revenueSeries: RevenuePoint[];
  salesByCategory: ShareItem[];
  topProducts: TopProduct[];
  recentOrders: RecentOrder[];
  customersByRegion: ShareItem[];
  alerts: DashboardAlerts;
}

/** Preset windows offered by the topbar date picker. */
export type DashboardRangeKey = '7d' | '30d' | '90d';

export const DASHBOARD_RANGE_OPTIONS: { key: DashboardRangeKey; label: string; days: number }[] = [
  { key: '7d', label: 'Last 7 days', days: 7 },
  { key: '30d', label: 'Last 30 days', days: 30 },
  { key: '90d', label: 'Last 90 days', days: 90 },
];

export function isDashboardRangeKey(value: string | null | undefined): value is DashboardRangeKey {
  return DASHBOARD_RANGE_OPTIONS.some((option) => option.key === value);
}
