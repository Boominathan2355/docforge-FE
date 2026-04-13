<template>
  <div class="page-viewer">
    <!-- Loading state -->
    <div v-if="loading" class="loading-state">
      <span class="spinner">↻</span> Loading page...
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="error-msg">
      {{ error }}
    </div>

    <!-- Ready state -->
    <div v-else-if="page" class="page-content">
      <!-- Breadcrumbs -->
      <nav v-if="breadcrumbs.length" class="breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li v-for="(b, index) in breadcrumbs" :key="b._id">
            <router-link :to="`/spaces/${spaceId}/pages/${b._id}`" class="breadcrumb-link">
              {{ b.title }}
            </router-link>
            <span v-if="index < breadcrumbs.length - 1" class="separator">/</span>
          </li>
        </ol>
      </nav>

      <!-- Title -->
      <header class="page-header">
        <h1 class="page-title">{{ page.title }}</h1>
        <div class="page-meta">
          Last updated by {{ page.updatedBy?.name }} on {{ new Date(page.updatedAt).toLocaleDateString() }}
        </div>
      </header>

      <!-- Content (Sanitized and Rendered safely) -->
      <div 
        class="rich-content" 
        v-html="sanitizedContent"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import DOMPurify from 'dompurify';
import { pageApi } from '../../services/page.api';
import type { Page, BreadcrumbItem } from '../../types/models';

const props = defineProps<{
  pageId: string;
  spaceId: string;
}>();

const loading = ref(false);
const error = ref<string | null>(null);
const page = ref<Page | null>(null);
const breadcrumbs = ref<BreadcrumbItem[]>([]);

// Define a computed property that sanitizes the returned HTML content.
// By doing this we safely inject user-generated or imported external content using v-html.
const sanitizedContent = computed(() => {
  if (!page.value || !page.value.content) return '';
  return DOMPurify.sanitize(page.value.content, {
    // Specifically target Wiki requirements: internal links, embedded attachments, table/image rendering
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'p', 'a', 'ul', 'ol',
      'nl', 'li', 'b', 'i', 'strong', 'em', 'strike', 'code', 'hr', 'br', 'div',
      'table', 'thead', 'caption', 'tbody', 'tr', 'th', 'td', 'pre', 'iframe',
      'img', 'span', 'figure', 'figcaption', 'del', 'sup', 'sub'
    ],
    // Allows attachment URLs and anchors
    ALLOWED_ATTR: ['href', 'name', 'target', 'src', 'alt', 'title', 'class', 'style', 'width', 'height'],
    // Protect against XSS but allow data URIs if they upload locally before S3 transition
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  });
});

const loadPageContext = async () => {
  if (!props.pageId) return;

  loading.value = true;
  error.value = null;

  try {
    const [fetchedPage, fetchedBreadcrumbs] = await Promise.all([
      pageApi.get(props.pageId),
      pageApi.getBreadcrumbs(props.pageId).catch(() => []) // fallback safely
    ]);
    
    page.value = fetchedPage;
    breadcrumbs.value = fetchedBreadcrumbs;
  } catch (err: any) {
    error.value = err?.response?.data?.message || 'Failed to load page content.';
    page.value = null;
    breadcrumbs.value = [];
  } finally {
    loading.value = false;
  }
};

// Reactively handle navigation between different pages!
watch(() => props.pageId, loadPageContext, { immediate: true });
</script>

<style scoped>
.page-viewer {
  max-width: 900px;
  margin: 0 auto;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #172b4d;
}

.loading-state,
.error-msg {
  padding: 40px;
  text-align: center;
  font-size: 0.95rem;
}

.loading-state {
  color: #6b778c;
}

.error-msg {
  color: #de350b;
  background-color: #ffebe6;
  border-radius: 4px;
}

.spinner {
  display: inline-block;
  animation: spin 1s linear infinite;
  margin-right: 8px;
}

@keyframes spin {
  100% { transform: rotate(360deg); }
}

.breadcrumbs {
  margin-bottom: 16px;
  font-size: 0.85rem;
  color: #5e6c84;
}

.breadcrumbs ol {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.breadcrumbs li {
  display: flex;
  align-items: center;
}

.breadcrumb-link {
  color: #5e6c84;
  text-decoration: none;
}

.breadcrumb-link:hover {
  text-decoration: underline;
  color: #0052cc;
}

.separator {
  margin: 0 8px;
  color: #dfe1e6;
}

.page-header {
  margin-bottom: 32px;
  border-bottom: 1px solid #dfe1e6;
  padding-bottom: 16px;
}

.page-title {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.25;
  margin: 0 0 8px 0;
  color: #172b4d;
}

.page-meta {
  font-size: 0.85rem;
  color: #6b778c;
}

/* Rich Content Render Target (Sanitized Sandbox) */
.rich-content {
  font-size: 1rem;
  line-height: 1.6;
  color: #172b4d;
}

/* Minimal typograpy styling mimicking Confluence */
:deep(.rich-content h1) { font-size: 2rem; margin-top: 2rem; font-weight: 600; }
:deep(.rich-content h2) { font-size: 1.5rem; margin-top: 1.75rem; font-weight: 600; }
:deep(.rich-content h3) { font-size: 1.25rem; margin-top: 1.5rem; font-weight: 600; }
:deep(.rich-content p) { margin-top: 0; margin-bottom: 1rem; }
:deep(.rich-content a) { color: #0052cc; text-decoration: none; }
:deep(.rich-content a:hover) { text-decoration: underline; }
:deep(.rich-content img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 1rem 0;
  border: 1px solid #dfe1e6;
}
:deep(.rich-content ul), :deep(.rich-content ol) { margin-bottom: 1rem; padding-left: 2rem; }
:deep(.rich-content blockquote) {
  border-left: 4px solid #dfe1e6;
  padding-left: 1rem;
  margin-left: 0;
  color: #5e6c84;
}
:deep(.rich-content table) {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1rem;
}
:deep(.rich-content tf), :deep(.rich-content td) {
  border: 1px solid #dfe1e6;
  padding: 8px;
}
:deep(.rich-content th) { background-color: #f4f5f7; font-weight: 600; text-align: left; }
</style>