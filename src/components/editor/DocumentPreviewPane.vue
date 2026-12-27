<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { CodeLanguage, ContentFormat } from '@/types';
import { sanitizeHtmlFragment } from '@/utils/html-sanitizer';
import { renderMarkdownToHtml } from '@/utils/markdown-renderer';

const router = useRouter();

const props = withDefaults(
  defineProps<{
    title: string;
    content: string;
    format: ContentFormat;
    codeLang?: CodeLanguage;
  }>(),
  {
    codeLang: 'typescript',
  },
);

const renderedHtml = computed<string>(() => {
  if (props.format === 'html') {
    return sanitizeHtmlFragment(props.content);
  }
  return renderMarkdownToHtml(props.content);
});

function handleProseClick(event: MouseEvent): void {
  const anchor = (event.target as HTMLElement | null)?.closest('a');
  if (!anchor) return;
  const href = anchor.getAttribute('href');
  if (href && href.startsWith('/projects/')) {
    event.preventDefault();
    void router.push(href);
  }
}
</script>

<template>
  <div class="doc-preview">
    <article class="prose-doc" @click="handleProseClick">
      <h1 v-if="title">{{ title }}</h1>
      <pre v-if="format === 'code'"><code :data-lang="codeLang">{{ content }}</code></pre>
      <div v-else v-html="renderedHtml" />
    </article>
  </div>
</template>

<style scoped>
.doc-preview {
  flex: 1;
  overflow-y: auto;
  padding: 28px 32px;
  background: var(--panel-color);
  border-top: 1px solid var(--border-color);
}
</style>
