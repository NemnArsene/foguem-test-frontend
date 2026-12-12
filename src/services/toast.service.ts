import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  durationMs: number;
}

interface ToastState {
  toasts: ToastMessage[];
  push: (toast: Omit<ToastMessage, 'id'>) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { ...toast, id }],
    }));
    if (toast.durationMs > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((item) => item.id !== id),
        }));
      }, toast.durationMs);
    }
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
  clear: () => set({ toasts: [] }),
}));

export const toastService = {
  success(message: string, title?: string, durationMs = 4000) {
    return useToastStore.getState().push({ type: 'success', title, message, durationMs });
  },
  error(message: string, title = 'Error', durationMs = 5500) {
    return useToastStore.getState().push({ type: 'error', title, message, durationMs });
  },
  info(message: string, title?: string, durationMs = 4000) {
    return useToastStore.getState().push({ type: 'info', title, message, durationMs });
  },
  warning(message: string, title = 'Warning', durationMs = 5000) {
    return useToastStore.getState().push({ type: 'warning', title, message, durationMs });
  },
  dismiss(id: string) {
    useToastStore.getState().dismiss(id);
  },
  clear() {
    useToastStore.getState().clear();
  },
};
