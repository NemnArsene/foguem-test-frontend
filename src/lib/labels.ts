import type { CancellationReason, Region } from '@/types/api';

export const REGION_LABELS: Record<Region, string> = {
  ADAMAOUA: 'Adamaoua',
  CENTRE: 'Centre',
  EAST: 'East',
  FAR_NORTH: 'Far North',
  LITTORAL: 'Littoral',
  NORTH: 'North',
  NORTH_WEST: 'North-West',
  SOUTH: 'South',
  SOUTH_WEST: 'South-West',
  WEST: 'West',
};

export const REGIONS: Region[] = Object.keys(REGION_LABELS) as Region[];

export const CANCELLATION_REASON_LABELS: Record<CancellationReason, string> = {
  OUT_OF_STOCK: 'Out of stock',
  CUSTOMER_REQUEST: 'Customer request',
  PAYMENT_ISSUE: 'Payment issue',
  OTHER: 'Other',
};

export const CLIENT_CANCELLATION_REASONS: CancellationReason[] = ['CUSTOMER_REQUEST', 'OTHER'];

export const ADMIN_CANCELLATION_REASONS: CancellationReason[] = [
  'OUT_OF_STOCK',
  'CUSTOMER_REQUEST',
  'PAYMENT_ISSUE',
  'OTHER',
];

export function formatRegionLabel(region: Region | null | undefined): string {
  if (!region) return '-';
  return REGION_LABELS[region] ?? region;
}

export function formatCancellationReason(reason: CancellationReason | null | undefined): string {
  if (!reason) return '-';
  return CANCELLATION_REASON_LABELS[reason] ?? reason;
}
