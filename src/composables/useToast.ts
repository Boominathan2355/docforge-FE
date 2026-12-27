import { ref } from 'vue';
import type { ToastItem, ToastVariant } from '@/types';

const toasts = ref<ToastItem[]>([]);

export function useToast() {
  function push(message: string, type: ToastVariant = 'info', duration = 3200): string {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    toasts.value = [...toasts.value, { id, message, type, duration }];
    if (duration > 0) {
      setTimeout(() => {
        dismiss(id);
      }, duration);
    }
    return id;
  }

  function dismiss(id: string): void {
    toasts.value = toasts.value.filter((item) => item.id !== id);
  }

  return {
    toasts,
    push,
    dismiss,
  };
}
