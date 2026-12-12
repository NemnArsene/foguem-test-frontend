import { beforeEach, describe, expect, it } from 'vitest';
import { toastService, useToastStore } from '../toast.service';

describe('toastService', () => {
  beforeEach(() => {
    toastService.clear();
  });

  it('pushes success, error, info and warning toasts and dismisses them', () => {
    const id1 = toastService.success('Order placed', 'Success', 0);
    const id2 = toastService.error('Insufficient stock', 'Error', 0);
    toastService.info('Signed out', undefined, 0);
    toastService.warning('Low stock', 'Notice', 0);

    const state = useToastStore.getState();
    expect(state.toasts).toHaveLength(4);
    expect(state.toasts.map((t) => t.type)).toEqual(['success', 'error', 'info', 'warning']);

    toastService.dismiss(id1);
    expect(useToastStore.getState().toasts.some((t) => t.id === id1)).toBe(false);
    expect(useToastStore.getState().toasts.some((t) => t.id === id2)).toBe(true);
  });
});
