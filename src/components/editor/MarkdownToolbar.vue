<script setup lang="ts">
export interface MarkdownSnippet {
  before: string;
  after?: string;
  placeholder?: string;
}

withDefaults(
  defineProps<{
    disabled?: boolean;
  }>(),
  {
    disabled: false,
  },
);

const emit = defineEmits<{
  (e: 'insert', snippet: MarkdownSnippet): void;
  (e: 'copy'): void;
  (e: 'export-md'): void;
  (e: 'export-html'): void;
}>();

const SNIPPETS: ReadonlyArray<{ label: string; title: string; snippet: MarkdownSnippet }> = [
  { label: 'B', title: 'Bold (Mod+B)', snippet: { before: '**', after: '**', placeholder: 'bold text' } },
  { label: 'I', title: 'Italic (Mod+I)', snippet: { before: '*', after: '*', placeholder: 'italic text' } },
  { label: 'H2', title: 'Heading 2', snippet: { before: '## ', after: '', placeholder: 'Section heading' } },
  { label: '</>', title: 'Inline code', snippet: { before: '`', after: '`', placeholder: 'code' } },
  { label: 'Link', title: 'Insert link', snippet: { before: '[', after: '](https://example.com)', placeholder: 'link text' } },
  { label: 'List', title: 'Bullet list', snippet: { before: '- ', after: '', placeholder: 'List item' } },
  { label: 'Quote', title: 'Blockquote', snippet: { before: '> ', after: '', placeholder: 'Callout note' } },
  {
    label: 'Table',
    title: 'Markdown table',
    snippet: {
      before: '\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n',
      after: '',
      placeholder: '',
    },
  },
];
</script>

<template>
  <div class="md-toolbar" role="toolbar" aria-label="Markdown formatting">
    <div class="md-toolbar__group">
      <button
        v-for="item in SNIPPETS"
        :key="item.label"
        type="button"
        class="symbol-btn"
        :title="item.title"
        :disabled="disabled"
        @click="emit('insert', item.snippet)"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="md-toolbar__group">
      <button type="button" class="symbol-btn" title="Copy active source" @click="emit('copy')">
        Copy
      </button>
      <button type="button" class="symbol-btn" title="Export Markdown" @click="emit('export-md')">
        .md
      </button>
      <button type="button" class="symbol-btn" title="Export HTML" @click="emit('export-html')">
        .html
      </button>
    </div>
  </div>
</template>

<style scoped>
.md-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px 12px;
  background: var(--surface-subtle);
  border-bottom: 1px solid var(--border-color);
}

.md-toolbar__group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
</style>
