<script setup lang="ts">
import type { EditorMode } from '@/types';

defineProps<{
  modelValue: EditorMode;
  canEdit?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', mode: EditorMode): void;
}>();

const MODES: ReadonlyArray<{ id: EditorMode; label: string; symbol: string }> = [
  { id: 'markdown', label: 'Markdown', symbol: '¶' },
  { id: 'html', label: 'HTML', symbol: '‹›' },
  { id: 'code', label: 'Code', symbol: '{ }' },
  { id: 'preview', label: 'Preview', symbol: '◈' },
];
</script>

<template>
  <div class="editor-mode-tabs" role="tablist" aria-label="Editor mode">
    <button
      v-for="tab in MODES"
      :key="tab.id"
      type="button"
      role="tab"
      class="editor-mode-tabs__btn"
      :class="{ 'editor-mode-tabs__btn--active': modelValue === tab.id }"
      :aria-selected="modelValue === tab.id"
      :disabled="!canEdit && tab.id !== 'preview'"
      @click="emit('update:modelValue', tab.id)"
    >
      <span class="editor-mode-tabs__sym" aria-hidden="true">{{ tab.symbol }}</span>
      <span>{{ tab.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.editor-mode-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
}

.editor-mode-tabs__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted-text);
  border-radius: var(--radius-sm);
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.editor-mode-tabs__btn:hover:not(:disabled) {
  color: var(--ink-color);
}

.editor-mode-tabs__btn--active {
  background: var(--panel-color);
  border-color: var(--border-color);
  color: var(--accent-color-strong);
}

.editor-mode-tabs__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.editor-mode-tabs__sym {
  font-family: var(--font-mono);
  font-size: 11px;
}
</style>
