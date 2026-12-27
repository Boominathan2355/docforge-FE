<script setup lang="ts">
import type { ContentFormat, EditorMode } from '@/types';

const props = withDefaults(
  defineProps<{
    modelValue: EditorMode;
    activeFormat?: ContentFormat;
    canEdit?: boolean;
  }>(),
  {
    activeFormat: 'markdown',
    canEdit: true,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', mode: EditorMode): void;
  (e: 'update:format', format: ContentFormat): void;
}>();

function selectEdit(): void {
  emit('update:modelValue', props.activeFormat);
}

function selectPreview(): void {
  emit('update:modelValue', 'preview');
}

function handleFormatChange(event: Event): void {
  const nextFormat = (event.target as HTMLSelectElement).value as ContentFormat;
  emit('update:format', nextFormat);
  emit('update:modelValue', nextFormat);
}
</script>

<template>
  <div class="editor-mode-bar">
    <div class="editor-mode-tabs" role="tablist" aria-label="Editor mode">
      <button
        type="button"
        role="tab"
        class="editor-mode-tabs__btn"
        :class="{ 'editor-mode-tabs__btn--active': modelValue !== 'preview' }"
        :aria-selected="modelValue !== 'preview'"
        :disabled="!canEdit"
        @click="selectEdit"
      >
        <span class="editor-mode-tabs__sym" aria-hidden="true">¶</span>
        <span>Edit</span>
      </button>

      <button
        type="button"
        role="tab"
        class="editor-mode-tabs__btn"
        :class="{ 'editor-mode-tabs__btn--active': modelValue === 'preview' }"
        :aria-selected="modelValue === 'preview'"
        @click="selectPreview"
      >
        <span class="editor-mode-tabs__sym" aria-hidden="true">›</span>
        <span>Preview</span>
      </button>
    </div>

    <label v-if="canEdit" class="editor-mode-bar__format">
      <span class="editor-mode-bar__label">Format</span>
      <select
        class="field-select editor-mode-bar__select"
        :value="activeFormat"
        aria-label="Document format"
        @change="handleFormatChange"
      >
        <option value="markdown">Markdown (Primary)</option>
        <option value="html">HTML</option>
        <option value="code">Code</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.editor-mode-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
}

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
  padding: 4px 12px;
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

.editor-mode-bar__format {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.editor-mode-bar__label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
}

.editor-mode-bar__select {
  width: auto;
  padding: 4px 10px;
  font-size: 12px;
}
</style>
