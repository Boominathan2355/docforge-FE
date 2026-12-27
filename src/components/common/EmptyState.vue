<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    description?: string;
    symbol?: string;
    actionLabel?: string;
  }>(),
  {
    description: '',
    symbol: '§',
    actionLabel: '',
  },
);

const emit = defineEmits<{
  (e: 'action'): void;
}>();
</script>

<template>
  <div class="empty-state card">
    <div class="empty-state__symbol" aria-hidden="true">{{ symbol }}</div>
    <h3 class="empty-state__title">{{ title }}</h3>
    <p v-if="description" class="empty-state__desc">{{ description }}</p>
    <div v-if="actionLabel || $slots.actions" class="empty-state__actions">
      <button
        v-if="actionLabel"
        type="button"
        class="btn btn--primary btn--sm"
        @click="emit('action')"
      >
        {{ actionLabel }}
      </button>
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  padding: 28px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.empty-state__symbol {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 18px;
  color: var(--muted-text);
}

.empty-state__title {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--ink-color);
}

.empty-state__desc {
  margin: 0;
  max-width: 44ch;
  font-size: 13px;
  color: var(--muted-text);
  line-height: 1.5;
}

.empty-state__actions {
  margin-top: 6px;
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
