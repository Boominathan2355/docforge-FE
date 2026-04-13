<template>
  <div>
    <div class="grid gap-6">
      <section class="space-y-5">
        <article class="rounded-2xl border border-[var(--border-color)] bg-white p-8 shadow-sm">
          <div class="flex items-start justify-between mb-4">
            <div class="flex items-center gap-3">
              <div class="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-100 to-blue-100 flex items-center justify-center text-blue-600 shadow-sm border border-blue-200">
                 <span class="font-bold text-xl">{{ activeSpace?.name?.charAt(0) || 'S' }}</span>
              </div>
              <div>
                <h2 class="text-3xl font-bold tracking-tight text-slate-900">{{ activeSpace?.name || 'Loading space' }}</h2>
                <p class="text-xs uppercase tracking-wider font-semibold text-slate-500">{{ activeSpace?.key }}</p>
              </div>
            </div>
            <button
              class="flex items-center gap-1.5 rounded-lg bg-[var(--accent-color)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-color-strong)]"
              @click="openModal('root')"
            >
              + Create Page
            </button>
          </div>
          <p class="mt-2 text-sm text-[var(--muted-text)] max-w-2xl leading-relaxed">{{ activeSpace?.description || 'No description provided yet.' }}</p>
          
          <div class="mt-8">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-100 pb-2">Space Members</h4>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="member in activeSpace?.members || []"
                :key="member.user._id"
                class="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 pl-1.5 pr-3 py-1 text-xs font-medium text-slate-700 shadow-sm"
              >
                <div class="h-5 w-5 rounded-full bg-slate-300 flex items-center justify-center text-[10px] text-slate-600 uppercase">{{ member.user.name.charAt(0) }}</div>
                {{ member.user.name }}
                <span class="ml-1 text-[10px] text-slate-400 capitalize">{{ member.role }}</span>
              </span>
            </div>
          </div>
        </article>

        <article class="rounded-2xl border border-[var(--border-color)] bg-white p-6 shadow-sm">
          <div class="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
             <div class="h-6 w-6 rounded bg-orange-50 flex items-center justify-center text-orange-500">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
             </div>
            <h3 class="text-sm font-semibold tracking-wide text-slate-800">Search Results</h3>
          </div>

          <ul v-if="searchResults?.length" class="space-y-2">
            <li v-for="result in searchResults" :key="result._id">
              <RouterLink
                :to="`/space/${spaceId}/page/${result._id}`"
                class="group block rounded-xl border border-slate-100 p-4 transition-all hover:border-blue-200 hover:bg-blue-50 hover:shadow-sm"
              >
                <div class="flex items-center justify-between">
                  <p class="font-semibold text-slate-800 group-hover:text-blue-700">{{ result.title }}</p>
                  <span class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">v{{ result.version }}</span>
                </div>
                <p class="mt-1 text-xs text-slate-500">Updated {{ formatDate(result.updatedAt) }}</p>
              </RouterLink>
            </li>
          </ul>
          <div v-else class="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-100 bg-slate-50 p-8 text-center">
            <div class="h-10 w-10 rounded-full bg-white shadow-sm flex items-center justify-center mb-3">
               <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-slate-400"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <p class="text-sm font-medium text-slate-700">No results found</p>
            <p class="mt-1 text-xs text-slate-500">Start typing in the top search bar to query page title and content.</p>
          </div>
        </article>
      </section>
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
import { computed, onMounted, watch, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import { usePagesStore } from '../stores/pages';
import { useSpacesStore } from '../stores/spaces';

const route = useRoute();
const router = useRouter();
const spacesStore = useSpacesStore();
const pagesStore = usePagesStore();

const spaceId = computed(() => String(route.params.spaceId ?? ''));
const activeSpace = computed(() => spacesStore.activeSpace);
// Modal State
const isModalOpen = ref(false);
const modalType = ref<'root'|'child'>('root');
const targetParentId = ref<string | null>(null);
const newPageTitle = ref('');

const loadSpaceContext = () => {
  if (!spaceId.value) {
    return;
  }

  void spacesStore.fetchSpace(spaceId.value);
  void pagesStore.fetchTree(spaceId.value);
};

onMounted(() => {
  loadSpaceContext();
});

watch(spaceId, () => {
  loadSpaceContext();
});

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
  const title = newPageTitle.value.trim();
  if (!title) return;

  const payload = modalType.value === 'root' 
    ? { title } 
    : { title, parentPageId: targetParentId.value! };

  const page = await pagesStore.createPage(spaceId.value, payload);
  closeModal();
  await router.push(`/space/${spaceId.value}/page/${page._id}`);
};

const handleSearch = (query: string) => {
  void pagesStore.search(spaceId.value, query);
};

const formatDate = (value: string): string => {
  return new Date(value).toLocaleString();
};
</script>
