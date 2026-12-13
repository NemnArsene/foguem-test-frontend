import { apiFetch } from '@/lib/api-client';
import type { Dashboard, DashboardRangeKey } from '@/models';
import { DASHBOARD_RANGE_OPTIONS } from '@/models';

/** `yyyy-MM-dd` in UTC, the format the API expects for `from` / `to`. */
function toUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function resolveRange(rangeKey: DashboardRangeKey): { from: string; to: string } {
  const days = DASHBOARD_RANGE_OPTIONS.find((option) => option.key === rangeKey)?.days ?? 30;
  const to = new Date();
  const from = new Date(to.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return { from: toUtcDate(from), to: toUtcDate(to) };
}

export const dashboardService = {
  get(rangeKey?: DashboardRangeKey): Promise<Dashboard> {
    const params = new URLSearchParams();
    if (rangeKey) {
      const { from, to } = resolveRange(rangeKey);
      params.set('from', from);
      params.set('to', to);
    }
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<Dashboard>(`/dashboard${suffix}`);
  },
};
