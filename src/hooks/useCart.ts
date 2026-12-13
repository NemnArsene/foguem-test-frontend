'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Product, ProductCategory } from '@/models';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  maxStock: number;
  imageUrl?: string | null;
  category?: ProductCategory;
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
          const parsed = Math.floor(Number(quantity));
          const safeQty = Number.isFinite(parsed) ? Math.max(1, parsed) : 1;
          const stockLimit = product.stock > 0 ? product.stock : safeQty;
          const existing = state.items.find((item) => item.productId === product.id);
          if (existing) {
            const nextQty = Math.min(stockLimit, Math.max(1, existing.quantity + safeQty));
            return {
              items: state.items.map((item) =>
                item.productId === product.id
                  ? {
                      ...item,
                      name: product.name,
                      price: product.price,
                      maxStock: product.stock,
                      imageUrl: product.imageUrl ?? item.imageUrl ?? null,
                      category: product.category ?? item.category,
                      quantity: nextQty,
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
                imageUrl: product.imageUrl ?? null,
                category: product.category,
                quantity: Math.min(stockLimit, safeQty),
              },
            ],
          };
        }),
      updateQuantity: (productId, quantity) =>
        set((state) => {
          const parsed = Math.floor(Number(quantity));
          if (!Number.isFinite(parsed) || parsed <= 0) {
            return { items: state.items.filter((item) => item.productId !== productId) };
          }
          return {
            items: state.items.map((item) => {
              if (item.productId !== productId) return item;
              const capped = item.maxStock > 0 ? Math.min(item.maxStock, parsed) : parsed;
              return { ...item, quantity: Math.max(1, capped) };
            }),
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
