'use client';

import { useEffect } from 'react';
import { useCartStore } from '@/hooks/useCart';

/**
 * Reads the persisted cart after mount so the SSR HTML and the first client
 * render both start from an empty cart (see `skipHydration` in `useCart`).
 */
export function CartHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return null;
}
