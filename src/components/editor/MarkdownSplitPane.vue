<script setup lang="ts">
import { computed, ref } from 'vue';
import { renderMarkdownToHtml } from '@/utils/markdown-renderer';
import type { MarkdownSnippet } from './MarkdownToolbar.vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    readonly?: boolean;
  }>(),
  {
    readonly: false,
  },
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const textareaRef = ref<HTMLTextAreaElement | null>(null);

const renderedHtml = computed<string>(() => renderMarkdownToHtml(props.modelValue));

function handleInput(event: Event): void {
  const target = event.target as HTMLTextAreaElement;
  emit('update:modelValue', target.value);
}

function insertSnippet(snippet: MarkdownSnippet): void {
  const el = textareaRef.value;
  if (!el || props.readonly) return;

  const start = el.selectionStart ?? props.modelValue.length;
  const end = el.selectionEnd ?? props.modelValue.length;
  const selected = props.modelValue.slice(start, end) || snippet.placeholder || '';
  const inserted = `${snippet.before}${selected}${snippet.after || ''}`;
  const nextValue =
    props.modelValue.slice(0, start) + inserted + props.modelValue.slice(end);

  emit('update:modelValue', nextValue);
}

defineExpose({ insertSnippet });
</script>

<template>
  <div class="md-split">
    <div class="md-split__pane md-split__pane--editor">
      <div class="md-split__label">Markdown Source</div>
      <textarea
        ref="textareaRef"
        class="md-split__textarea"
        :value="modelValue"
        :readonly="readonly"
        aria-label="Markdown source editor"
        spellcheck="false"
        @input="handleInput"
      />
    </div>

    <div class="md-split__pane md-split__pane--preview">
      <div class="md-split__label">Live Preview</div>
      <div class="md-split__preview prose-doc" v-html="renderedHtml" />
    </div>
  </div>
</template>

<style scoped>
.md-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  flex: 1;
  min-height: 420px;
  border-top: 1px solid var(--border-color);
}

.md-split__pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.md-split__pane--editor {
  border-right: 1px solid var(--border-color);
  background: var(--panel-color);
}

.md-split__pane--preview {
  background: var(--bg-color);
}

.md-split__label {
  padding: 6px 12px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
  border-bottom: 1px solid var(--border-color);
  background: var(--surface-subtle);
}

.md-split__textarea {
  flex: 1;
  width: 100%;
  min-height: 360px;
  border: none;
  resize: none;
  padding: 16px;
  background: transparent;
  font-family: var(--font-mono);
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-color);
}

.md-split__textarea:focus {
  outline: none;
}

.md-split__preview {
  flex: 1;
  overflow-y: auto;
  padding: 18px 22px;
  width: 100%;
}

@media (max-width: 900px) {
  .md-split {
    grid-template-columns: minmax(0, 1fr);
  }
  .md-split__pane--editor {
    border-right: none;
    border-bottom: 1px solid var(--border-color);
  }
}
</style>
