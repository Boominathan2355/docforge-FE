<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import { escapeHtml } from '@/utils/markdown-renderer';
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

const editorRef = ref<HTMLDivElement | null>(null);
let isInternalUpdate = false;

function formatInlineTokens(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(
    /`([^`]+)`/g,
    '<span class="md-inline-code"><span class="md-syntax">`</span>$1<span class="md-syntax">`</span></span>',
  );
  out = out.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="md-bold"><span class="md-syntax">**</span>$1<span class="md-syntax">**</span></strong>',
  );
  out = out.replace(
    /(^|[^*])\*([^*]+)\*(?!\*)/g,
    '$1<em class="md-italic"><span class="md-syntax">*</span>$2<span class="md-syntax">*</span></em>',
  );
  out = out.replace(
    /~~([^~]+)~~/g,
    '<del class="md-strike"><span class="md-syntax">~~</span>$1<span class="md-syntax">~~</span></del>',
  );
  return out;
}

function buildStyledMarkdownHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  return lines
    .map((line) => {
      if (line.length === 0) {
        return '<div class="md-line"><br /></div>';
      }

      const h1 = line.match(/^(#)\s+(.*)$/);
      if (h1) {
        return `<div class="md-line md-h1"><span class="md-syntax">${h1[1]} </span>${formatInlineTokens(h1[2])}</div>`;
      }

      const h2 = line.match(/^(##)\s+(.*)$/);
      if (h2) {
        return `<div class="md-line md-h2"><span class="md-syntax">${h2[1]} </span>${formatInlineTokens(h2[2])}</div>`;
      }

      const h3 = line.match(/^(###+)\s+(.*)$/);
      if (h3) {
        return `<div class="md-line md-h3"><span class="md-syntax">${h3[1]} </span>${formatInlineTokens(h3[2])}</div>`;
      }

      const ol = line.match(/^(\d+\.)\s*(.*)$/);
      if (ol) {
        return `<div class="md-line md-list"><span class="md-syntax">${ol[1]} </span>${formatInlineTokens(ol[2])}</div>`;
      }

      const ul = line.match(/^([-*])\s+(.*)$/);
      if (ul) {
        return `<div class="md-line md-list"><span class="md-syntax">${ul[1]} </span>${formatInlineTokens(ul[2])}</div>`;
      }

      const quote = line.match(/^(>)\s?(.*)$/);
      if (quote) {
        return `<div class="md-line md-quote"><span class="md-syntax">&gt; </span>${formatInlineTokens(quote[2])}</div>`;
      }

      return `<div class="md-line">${formatInlineTokens(line)}</div>`;
    })
    .join('');
}

function readPlainText(container: HTMLElement): string {
  const children = Array.from(container.children);
  if (children.length === 0) {
    return container.innerText.replace(/\r\n/g, '\n');
  }
  return children
    .map((child) => {
      const text = (child as HTMLElement).innerText.replace(/\n$/, '');
      return text;
    })
    .join('\n');
}

function getSelectionOffsets(container: HTMLElement): { start: number; end: number } {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    const len = props.modelValue.length;
    return { start: len, end: len };
  }

  const range = selection.getRangeAt(0);
  const preStart = range.cloneRange();
  preStart.selectNodeContents(container);
  preStart.setEnd(range.startContainer, range.startOffset);

  const preEnd = range.cloneRange();
  preEnd.selectNodeContents(container);
  preEnd.setEnd(range.endContainer, range.endOffset);

  return {
    start: preStart.toString().length,
    end: preEnd.toString().length,
  };
}

function setSelectionOffsets(container: HTMLElement, start: number, end: number): void {
  const selection = window.getSelection();
  if (!selection) return;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let charCount = 0;
  let startNode: Node | null = null;
  let startOffset = 0;
  let endNode: Node | null = null;
  let endOffset = 0;

  let current = walker.nextNode();
  while (current) {
    const len = current.textContent?.length ?? 0;
    if (!startNode && charCount + len >= start) {
      startNode = current;
      startOffset = Math.max(0, start - charCount);
    }
    if (!endNode && charCount + len >= end) {
      endNode = current;
      endOffset = Math.max(0, end - charCount);
      break;
    }
    charCount += len;
    current = walker.nextNode();
  }

  const range = document.createRange();
  if (startNode && endNode) {
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
  } else {
    range.selectNodeContents(container);
    range.collapse(false);
  }
  selection.removeAllRanges();
  selection.addRange(range);
}

function syncDom(value: string, preserveCaret = false): void {
  const el = editorRef.value;
  if (!el) return;
  const offsets = preserveCaret ? getSelectionOffsets(el) : null;
  el.innerHTML = buildStyledMarkdownHtml(value);
  if (offsets) {
    setSelectionOffsets(el, offsets.start, offsets.end);
  }
}

function handleInput(): void {
  const el = editorRef.value;
  if (!el || props.readonly) return;
  const offsets = getSelectionOffsets(el);
  const nextValue = readPlainText(el);
  isInternalUpdate = true;
  emit('update:modelValue', nextValue);
  void nextTick(() => {
    syncDom(nextValue, false);
    setSelectionOffsets(el, offsets.start, offsets.end);
    isInternalUpdate = false;
  });
}

function insertSnippet(snippet: MarkdownSnippet): void {
  const el = editorRef.value;
  if (!el || props.readonly) return;

  el.focus();
  const { start, end } = getSelectionOffsets(el);
  const selected = props.modelValue.slice(start, end) || snippet.placeholder || '';
  const inserted = `${snippet.before}${selected}${snippet.after || ''}`;
  const nextValue =
    props.modelValue.slice(0, start) + inserted + props.modelValue.slice(end);

  const cursorStart = start + snippet.before.length;
  const cursorEnd = cursorStart + selected.length;

  emit('update:modelValue', nextValue);
  void nextTick(() => {
    syncDom(nextValue, false);
    el.focus();
    setSelectionOffsets(el, cursorStart, cursorEnd);
  });
}

onMounted(() => {
  syncDom(props.modelValue, false);
});

watch(
  () => props.modelValue,
  (next) => {
    if (!isInternalUpdate) {
      syncDom(next, false);
    }
  },
);

defineExpose({ insertSnippet });
</script>

<template>
  <div class="md-editor">
    <div class="md-editor__label">Markdown Editor</div>
    <div class="md-editor__scroll">
      <div
        ref="editorRef"
        class="md-editor__surface"
        :contenteditable="!readonly"
        role="textbox"
        aria-multiline="true"
        aria-label="Markdown editor"
        spellcheck="true"
        @input="handleInput"
      />
    </div>
  </div>
</template>

<style scoped>
.md-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 460px;
  background: var(--panel-color);
  border-top: 1px solid var(--border-color);
}

.md-editor__label {
  padding: 6px 16px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
  border-bottom: 1px solid var(--border-color);
}

.md-editor__scroll {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.md-editor__surface {
  max-width: 72ch;
  margin: 0 auto;
  min-height: 360px;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.75;
  color: var(--ink-color);
  outline: none;
  white-space: pre-wrap;
  word-break: break-word;
}

.md-editor__surface :deep(.md-line) {
  min-height: 1.75em;
}

.md-editor__surface :deep(.md-h1) {
  font-family: var(--font-display);
  font-size: 1.85em;
  font-weight: 700;
  line-height: 1.3;
  margin: 0.5em 0 0.25em;
}

.md-editor__surface :deep(.md-h2) {
  font-family: var(--font-display);
  font-size: 1.45em;
  font-weight: 700;
  line-height: 1.35;
  margin: 0.5em 0 0.25em;
}

.md-editor__surface :deep(.md-h3) {
  font-family: var(--font-display);
  font-size: 1.2em;
  font-weight: 700;
  line-height: 1.4;
  margin: 0.4em 0 0.2em;
}

.md-editor__surface :deep(.md-syntax) {
  color: var(--muted-text);
  font-weight: 400;
}

.md-editor__surface :deep(.md-bold) {
  font-weight: 700;
}

.md-editor__surface :deep(.md-italic) {
  font-style: italic;
}

.md-editor__surface :deep(.md-strike) {
  text-decoration: line-through;
}

.md-editor__surface :deep(.md-inline-code) {
  font-family: var(--font-mono);
  font-size: 0.9em;
  background: var(--surface-subtle);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 1px 4px;
}

.md-editor__surface :deep(.md-list) {
  padding-left: 1em;
}

.md-editor__surface :deep(.md-quote) {
  padding-left: 12px;
  border-left: 3px solid var(--accent-color);
  color: var(--muted-text);
}
</style>
