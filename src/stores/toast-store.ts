import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastState {
  toasts: Toast[];
  add: (toast: Omit<Toast, 'id'> & { id?: string }) => void;
  remove: (id: string) => void;
}

const MAX_TOASTS = 4;

/** Not `crypto.randomUUID`, which is missing on plain HTTP, such as a LAN address. */
let lastId = 0;
const nextId = () => `toast-${(lastId += 1)}`;

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  /** Reusing an `id` replaces that toast, so repeated errors do not pile up. */
  add: ({ id = nextId(), ...toast }) =>
    set((state) => ({
      toasts: [...state.toasts.filter((item) => item.id !== id), { ...toast, id }].slice(
        -MAX_TOASTS,
      ),
    })),
  remove: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}));

const notify = (type: ToastType) => (title: string, message?: string) =>
  useToastStore.getState().add({ type, title, message });

/** Works inside and outside React: `toast.success('Saved')`. */
export const toast = {
  success: notify('success'),
  error: notify('error'),
  warning: notify('warning'),
  info: notify('info'),
};
