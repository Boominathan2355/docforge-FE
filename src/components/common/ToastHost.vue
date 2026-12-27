<script setup lang="ts">
import { computed } from 'vue';
import type { ToastItem, ToastVariant } from '@/types';
import { useToast } from '@/composables/useToast';

const props = defineProps<{
  items?: ToastItem[];
}>();

const emit = defineEmits<{
  (e: 'dismiss', id: string): void;
}>();

const { toasts, dismiss } = useToast();

const visibleToasts = computed<ToastItem[]>(() => props.items ?? toasts.value);

function handleDismiss(id: string): void {
  if (props.items) {
    emit('dismiss', id);
  } else {
    dismiss(id);
  }
}

function variantSymbol(variant?: ToastVariant): string {
  if (variant === 'success') return '✓';
  if (variant === 'warning') return '!';
  if (variant === 'error') return '×';
  return 'i';
}
</script>

<template>
  <div class="toast-host" aria-live="polite" aria-atomic="true">
    <div
      v-for="item in visibleToasts"
      :key="item.id"
      class="toast-item card"
      :class="`toast-item--${item.type || 'info'}`"
      role="status"
    >
      <span class="toast-item__glyph" aria-hidden="true">{{ variantSymbol(item.type) }}</span>
      <span class="toast-item__msg">{{ item.message }}</span>
      <button
        type="button"
        class="symbol-btn"
        aria-label="Dismiss notification"
        @click="handleDismiss(item.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 70;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 340px;
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  font-size: 13px;
  border-left: 3px solid var(--accent-color);
}

.toast-item--success {
  border-left-color: var(--accent-color-strong);
}

.toast-item--warning,
.toast-item--error {
  border-left-color: var(--ink-color);
}

.toast-item__glyph {
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.toast-item__msg {
  flex: 1;
  line-height: 1.4;
}
</style>
