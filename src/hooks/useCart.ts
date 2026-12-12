'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Product } from '@/types/api';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  maxStock: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (product, quantity = 1) =>
        set((state) => {
          const safeQty = Math.max(1, quantity);
          const existing = state.items.find((item) => item.productId === product.id);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.productId === product.id
                  ? {
                      ...item,
                      name: product.name,
                      price: product.price,
                      maxStock: product.stock,
                      quantity: item.quantity + safeQty,
                    }
                  : item,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                productId: product.id,
                name: product.name,
                price: product.price,
                maxStock: product.stock,
                quantity: safeQty,
              },
            ],
          };
        }),
      updateQuantity: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((item) => item.productId !== productId) };
          }
          return {
            items: state.items.map((item) =>
              item.productId === productId ? { ...item, quantity } : item,
            ),
          };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'orderly-cart',
      storage: createJSONStorage(() => localStorage),
      // localStorage is read synchronously during store creation on the client,
      // while the server always renders an empty cart: hydrating eagerly makes
      // the first client render differ from the SSR HTML (hydration error).
      // `CartHydrator` rehydrates right after mount instead.
      skipHydration: true,
    },
  ),
);
