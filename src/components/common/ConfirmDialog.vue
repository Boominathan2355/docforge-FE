<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
  }>(),
  {
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    danger: false,
  },
);

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="confirm-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.self="emit('cancel')"
    >
      <div class="confirm-dialog card">
        <div class="confirm-dialog__header">
          <h3 class="confirm-dialog__title">{{ title }}</h3>
          <button
            type="button"
            class="symbol-btn"
            aria-label="Close dialog"
            @click="emit('cancel')"
          >
            ×
          </button>
        </div>
        <p class="confirm-dialog__message">{{ message }}</p>
        <div class="confirm-dialog__actions">
          <button type="button" class="btn btn--sm" @click="emit('cancel')">
            {{ cancelLabel }}
          </button>
          <button
            type="button"
            class="btn btn--sm"
            :class="danger ? 'btn--danger' : 'btn--primary'"
            @click="emit('confirm')"
          >
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: color-mix(in srgb, var(--ink-color) 42%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.confirm-dialog {
  width: 100%;
  max-width: 420px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.confirm-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.confirm-dialog__title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.confirm-dialog__message {
  margin: 0;
  font-size: 13.5px;
  color: var(--muted-text);
  line-height: 1.5;
}

.confirm-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.btn--danger {
  border-color: var(--ink-color);
  background: var(--ink-color);
  color: var(--panel-color);
}
</style>
