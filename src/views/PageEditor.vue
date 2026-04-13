<template>
  <div>
    <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_260px]">
      <section class="space-y-5 rounded-2xl border border-[var(--border-color)] bg-[var(--panel-color)] p-5">
          <BreadcrumbTrail v-if="page" :space-id="spaceId" :page="page" />

        <div v-if="searchResults?.length" class="rounded-xl border border-[var(--border-color)] bg-white p-3">
          <p class="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted-text)]">Search Results</p>
          <ul class="space-y-1">
            <li v-for="result in searchResults" :key="result._id">
              <RouterLink
                :to="`/space/${spaceId}/page/${result._id}`"
                class="block rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--accent-soft)]"
              >
                {{ result.title }}
              </RouterLink>
            </li>
          </ul>
        </div>

        <div>
          <input
            v-model="title"
            type="text"
            class="w-full bg-transparent text-4xl font-semibold leading-tight text-[var(--ink-color)] outline-none"
            placeholder="Untitled page"
            @input="handleEditorInput"
          />
          <p class="mt-2 text-xs text-[var(--muted-text)]">
            Created by {{ page?.createdBy?.name || 'Unknown' }} · Last updated by {{ page?.updatedBy?.name || 'Unknown' }}
          </p>
        </div>

        <div class="flex items-center gap-3 border-b border-[var(--border-color)] pb-2">
          <button
            type="button"
            class="rounded-full px-3 py-1 text-sm"
            :class="!previewMode ? 'bg-[var(--accent-soft)] text-[var(--accent-color-strong)]' : 'text-[var(--muted-text)]'"
            @click="previewMode = false"
          >
            Write
          </button>
          <button
            type="button"
            class="rounded-full px-3 py-1 text-sm"
            :class="previewMode ? 'bg-[var(--accent-soft)] text-[var(--accent-color-strong)]' : 'text-[var(--muted-text)]'"
            @click="previewMode = true"
          >
            Preview
          </button>
        </div>

        <textarea
          v-if="!previewMode"
          v-model="content"
          rows="16"
          class="min-h-[420px] w-full rounded-xl border border-[var(--border-color)] bg-white p-4 font-mono text-sm leading-6 text-[var(--ink-color)] outline-none focus:border-[var(--accent-color)]"
          placeholder="Use markdown syntax to write your documentation..."
          @input="handleEditorInput"
        />

        <article
          v-else
          class="prose prose-slate max-w-none rounded-xl border border-[var(--border-color)] bg-white p-4"
          v-html="compiledMarkdown"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-4">
            <p class="text-xs text-[var(--muted-text)] font-medium">
              {{ pagesStore.isSaving ? 'Saving changes...' : 'Autosave enabled' }}
            </p>
            
            <div v-if="activeTypers.length > 0" class="flex items-center gap-2 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
              <div class="flex -space-x-1.5">
                 <div v-for="typer in activeTypers" :key="typer.userId" class="h-5 w-5 rounded-full bg-blue-500 border-2 border-white shadow-sm flex items-center justify-center text-[10px] text-white font-bold uppercase" :title="typer.userName">
                   {{ typer.userName.charAt(0) }}
                 </div>
              </div>
              <span class="text-xs text-blue-700 font-semibold animate-pulse">
                {{ activeTypers.length === 1 ? activeTypers[0].userName.split(' ')[0] + ' is typing...' : activeTypers.length + ' people typing...' }}
              </span>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-lg border border-[var(--border-color)] bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
              @click="createChildPage(page ? page._id : '')"
            >
              + Child Page
            </button>
            <button
              type="button"
              class="rounded-lg border border-[var(--border-color)] bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
              @click="saveNow"
            >
              Force Save
            </button>
            <button
              type="button"
              class="rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 transition px-4 py-1.5 text-xs font-semibold text-red-600 shadow-sm"
              @click="deleteCurrentPage"
            >
              Delete Page
            </button>
          </div>
        </div>

        <section class="space-y-3 border-t border-[var(--border-color)] pt-5">
          <h3 class="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--muted-text)]">Comments</h3>

          <div class="space-y-2 rounded-xl border border-[var(--border-color)] bg-white p-3">
            <p v-if="replyingToCommentId" class="text-xs text-[var(--muted-text)]">
              Replying to comment {{ replyingToCommentId }}
              <button type="button" class="ml-2 text-[var(--accent-color-strong)] hover:underline" @click="replyingToCommentId = null">
                Cancel
              </button>
            </p>
            <textarea
              v-model="newCommentBody"
              rows="3"
              class="w-full rounded-lg border border-[var(--border-color)] px-3 py-2 text-sm outline-none focus:border-[var(--accent-color)]"
              placeholder="Add a comment or mention teammates with @email"
            />
            <div class="flex justify-end">
              <button
                type="button"
                class="rounded-full bg-[var(--accent-color)] px-4 py-2 text-xs font-semibold text-white"
                @click="submitComment"
              >
                Post Comment
              </button>
            </div>
          </div>

          <CommentThread :comments="comments" @reply="prepareReply" />
        </section>
      </section>

      <aside class="space-y-3 rounded-2xl border border-[var(--border-color)] bg-white p-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-[var(--muted-text)]">Version History</h3>
          <button
            type="button"
            class="text-[10px] uppercase font-bold text-[var(--accent-color-strong)] hover:bg-[var(--accent-soft)] px-2 py-1 rounded transition"
            @click="showVersions = !showVersions"
          >
            {{ showVersions ? 'Hide' : 'Show' }}
          </button>
        </div>

        <ul v-if="showVersions" class="space-y-2 mt-2">
          <li
            v-for="version in versions"
            :key="version._id"
            class="group rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-blue-200 transition"
          >
            <div class="flex items-center justify-between">
              <span class="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm border border-slate-200">v{{ version.versionNumber }}</span>
              <p class="text-[10px] text-slate-500 font-medium">{{ formatDate(version.createdAt) }}</p>
            </div>
            <p class="mt-2 text-xs font-bold text-[var(--ink-color)] flex items-center gap-1.5">
               <span class="h-4 w-4 bg-slate-200 rounded-full flex items-center justify-center text-[8px]">{{ version.changedBy?.name?.charAt(0) || 'U' }}</span>
               {{ version.changedBy?.name || 'Unknown' }}
            </p>
            <p class="mt-1 line-clamp-2 text-xs text-slate-500 italic">{{ version.changeSummary || 'No summary' }}</p>
            
            <div class="mt-2 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                class="text-[10px] font-bold text-blue-600 hover:text-blue-700 underline disabled:opacity-50 disabled:cursor-not-allowed"
                @click="restoreVersion(version.versionNumber)"
                :disabled="pagesStore.isSaving"
              >
                {{ pagesStore.isSaving ? 'Restoring...' : 'Restore Version' }}
              </button>
            </div>
          </li>
        </ul>
      </aside>
    </div>

    <!-- Create Page Modal -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-900/5">
        <h3 class="text-lg font-semibold text-slate-900 mb-4">{{ modalType === 'root' ? 'Create Root Page' : 'Create Child Page' }}</h3>
        <form @submit.prevent="submitPage">
          <div class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Page Title</label>
              <input 
                v-model="newPageTitle" 
                type="text" 
                required 
                autofocus
                placeholder="E.g., Getting Started, API Reference" 
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-3">
            <button type="button" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition" @click="closeModal">Cancel</button>
            <button type="submit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition" :disabled="!newPageTitle.trim()">Create Page</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { io, type Socket } from 'socket.io-client';
import CommentThread from '../components/comments/CommentThread.vue';

import BreadcrumbTrail from '../components/navigation/BreadcrumbTrail.vue';
import { useAuthStore } from '../stores/auth';
import { useCommentsStore } from '../stores/comments';
import { usePagesStore } from '../stores/pages';
import { useSpacesStore } from '../stores/spaces';

const route = useRoute();
const router = useRouter();

const authStore = useAuthStore();
const spacesStore = useSpacesStore();
const pagesStore = usePagesStore();
const commentsStore = useCommentsStore();

const spaceId = computed(() => String(route.params.spaceId ?? ''));
const pageId = computed(() => String(route.params.pageId ?? ''));

const page = computed(() => pagesStore.currentPage);
const pageTree = computed(() => pagesStore.treeBySpace[spaceId.value] ?? []);
const breadcrumbs = computed(() => pagesStore.breadcrumbs);
const versions = computed(() => pagesStore.versions);
const comments = computed(() => commentsStore.commentsByPage[pageId.value] ?? []);
const searchResults = computed(() => pagesStore.searchResults);

const title = ref('');
const content = ref('');
const previewMode = ref(false);
const showVersions = ref(true);
const newCommentBody = ref('');
const replyingToCommentId = ref<string | null>(null);

interface ActiveTyper {
  userId: string;
  userName: string;
}
const activeTypers = ref<ActiveTyper[]>([]);

let socket: Socket | null = null;

// Modal State
const isModalOpen = ref(false);
const modalType = ref<'root'|'child'>('root');
const targetParentId = ref<string | null>(null);
const newPageTitle = ref('');

const compiledMarkdown = computed(() => {
  const html = marked.parse(content.value || '');
  return DOMPurify.sanitize(html as string);
});

const syncEditorValues = () => {
  if (!page.value) {
    return;
  }

  title.value = page.value.title;
  content.value = page.value.content || '';
};

const connectSocket = () => {
  if (socket) {
    socket.emit('leave-page', { pageId: pageId.value });
    socket.disconnect();
  }

  socket = io();
  socket.emit('join-page', { pageId: pageId.value });

  socket.on('typing:start', (payload: ActiveTyper) => {
    if (!activeTypers.value.find(t => t.userId === payload.userId)) {
      activeTypers.value.push(payload);
    }
  });

  socket.on('typing:stop', (payload: { userId: string }) => {
    activeTypers.value = activeTypers.value.filter(t => t.userId !== payload.userId);
  });

  socket.on('page:content-updated', (payload: { content: string }) => {
    if (payload.content !== content.value) {
      content.value = payload.content;
    }
  });
};

const loadEditorContext = async () => {
  if (!spaceId.value || !pageId.value) {
    return;
  }

  await spacesStore.fetchSpace(spaceId.value);
  await pagesStore.fetchTree(spaceId.value);
  await pagesStore.fetchPage(pageId.value);
  syncEditorValues();
  await pagesStore.fetchVersions(pageId.value);
  await pagesStore.fetchBreadcrumbs(pageId.value);
  await commentsStore.fetchComments(pageId.value);
  connectSocket();
};

onMounted(() => {
  void loadEditorContext();
});

watch([spaceId, pageId], () => {
  void loadEditorContext();
});

onUnmounted(() => {
  if (socket) {
    socket.emit('leave-page', { pageId: pageId.value });
    socket.disconnect();
  }
});

const persistPage = async (changeSummary: string) => {
  if (!page.value) {
    return;
  }

  await pagesStore.updatePage(page.value._id, {
    title: title.value,
    content: content.value,
    changeSummary,
  });

  await pagesStore.fetchVersions(page.value._id);
  await pagesStore.fetchBreadcrumbs(page.value._id);
};

const debouncedPersistPage = useDebounceFn(() => {
  if (!page.value) {
    return;
  }

  if (socket) {
    socket.emit('typing:stop', {
      pageId: page.value._id,
      userId: authStore.user?.id ?? 'anonymous',
    });
  }

  void persistPage('Auto-saved changes');
}, 1200);

const handleEditorInput = () => {
  if (socket && page.value) {
    socket.emit('typing:start', {
      pageId: page.value._id,
      userId: authStore.user?.id ?? 'anonymous',
      userName: authStore.user?.name ?? 'Anonymous',
    });
    
    socket.emit('page:content-updated', {
      pageId: page.value._id,
      content: content.value,
    });
  }

  debouncedPersistPage();
};

const saveNow = () => {
  void persistPage('Manual save');
};

const createChildPage = async (parentPageId: string) => {
  openModal('child', parentPageId);
};

const openModal = (type: 'root'|'child', parentId?: string) => {
  modalType.value = type;
  targetParentId.value = parentId || null;
  newPageTitle.value = '';
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  newPageTitle.value = '';
  targetParentId.value = null;
};

const submitPage = async () => {
  const newTitle = newPageTitle.value.trim();
  if (!newTitle) return;

  const payload = modalType.value === 'root' 
    ? { title: newTitle } 
    : { title: newTitle, parentPageId: targetParentId.value! };

  const createdPage = await pagesStore.createPage(spaceId.value, payload);
  closeModal();
    await router.push(`/space/${spaceId.value}/page/${createdPage._id}`);  };
const restoreVersion = async (versionNumber: number) => {
  if (pagesStore.isSaving) return;
  await pagesStore.restoreVersion(pageId.value, versionNumber);
  syncEditorValues();
};

const submitComment = async () => {
  const body = newCommentBody.value.trim();
  if (!body) {
    return;
  }

  await commentsStore.addComment(pageId.value, {
    body,
    parentCommentId: replyingToCommentId.value ?? undefined,
  });

  newCommentBody.value = '';
  replyingToCommentId.value = null;
};

const prepareReply = (commentId: string) => {
  replyingToCommentId.value = commentId;
};

const deleteCurrentPage = async () => {
  if (!page.value) {
    return;
  }

  const confirmed = window.confirm('Delete this page and all nested child pages?');
  if (!confirmed) {
    return;
  }

  await pagesStore.deletePage(page.value._id);
    await router.push(`/space/${spaceId.value}`);
  };

const handleSearch = (query: string) => {
  void pagesStore.search(spaceId.value, query);
};

const formatDate = (value: string): string => {
  return new Date(value).toLocaleString();
};
</script>
