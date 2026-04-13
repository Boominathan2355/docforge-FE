<template>
  <aside class="flex w-64 flex-col bg-[#f8fafc] px-3 py-4">
    <div class="mb-6 flex flex-col gap-4 px-2">
      <RouterLink to="/" class="flex items-center gap-2 block">
        <div class="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-color)] text-white shadow-sm">
          <BookOpen class="h-4 w-4" />
        </div>
        <h2 class="text-sm font-semibold tracking-wide text-[var(--ink-color)]">DocForge</h2>
      </RouterLink>

      <!-- Spaces Dropdown in Sidebar -->
      <div class="relative group" @mouseleave="closeSpacesMenu">
        <button
          type="button"
          class="flex w-full items-center justify-between rounded-lg bg-white px-3 py-2 border border-slate-200 shadow-sm text-sm font-semibold text-slate-700 hover:text-blue-600 focus:outline-none transition-colors"
          @mouseenter="openSpacesMenu"
          @click="toggleSpacesMenu"
        >
          <span>Spaces</span>
          <ChevronDown class="h-3.5 w-3.5 opacity-70" />
        </button>
        
        <div
          v-if="isSpacesMenuOpen"
          @mouseenter="openSpacesMenu"
          class="absolute left-0 mt-1 w-64 origin-top-left rounded-lg border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50 flex flex-col"
        >
          <p class="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Spaces</p>
          <div class="space-y-[2px] max-h-60 overflow-y-auto">
            <RouterLink
              v-for="space in spacesStore.spaces.slice(0, 5)"
              :key="space._id"
              :to="`/space/${space._id}`"
              class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-blue-600"
              @click="closeSpacesMenu"
            >
              <div class="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-blue-50 text-[10px] font-bold text-blue-600 shadow-sm border border-blue-100">
                {{ space.name.charAt(0) }}
              </div>
              <span class="truncate">{{ space.name }}</span>
            </RouterLink>
            <p v-if="!spacesStore.spaces.length" class="px-3 py-4 text-xs text-center text-slate-500 italic">No spaces found.</p>
          </div>
          
          <div class="my-2 border-t border-slate-100"></div>
          
          <div class="space-y-[2px]">
            <RouterLink to="/" class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer" @click="closeSpacesMenu">
              <span class="truncate">Space directory</span>
            </RouterLink>
            <div class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer" @click="emitCreateSpace">
              <span class="truncate">Create space</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Active Space Context -->
    <template v-if="spacesStore.activeSpace">
      <div class="flex items-center justify-between px-2 mb-2 group text-[var(--muted-text)] hover:text-[var(--ink-color)]">
        <span class="text-[11px] font-bold uppercase tracking-wider truncate max-w-[180px]">{{ spacesStore.activeSpace.name }} PAGES</span>
        <button
          type="button"
          class="opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-md p-1 transition hover:bg-slate-200 text-[var(--muted-text)] hover:text-[var(--ink-color)]"
          @click="emit('create-page', spacesStore.activeSpace._id)"
          title="Create new page"
        >
          <Plus class="h-4 w-4" />
        </button>
      </div>

      <div class="flex-1 space-y-[2px] overflow-y-auto mb-4 px-1">
        <SidebarPageTreeNode
          v-if="pagesStore.treeBySpace[spacesStore.activeSpace._id]?.length"
          :nodes="pagesStore.treeBySpace[spacesStore.activeSpace._id]"
          :space-id="spacesStore.activeSpace._id"
        />
        <p v-else class="px-2 mt-4 text-xs text-center text-[var(--muted-text)]">
          No pages yet.
        </p>
      </div>
    </template>

    <template v-else>
      <div class="flex-1 space-y-[2px] overflow-y-auto mb-4 flex flex-col items-center justify-center" v-if="spacesStore.spaces.length > 0">
        <p class="px-4 text-xs text-center text-[var(--muted-text)]">
          Select a space to view its pages.
        </p>
      </div>
      <div class="flex-1 space-y-[2px] overflow-y-auto mb-4 flex flex-col items-center justify-center" v-else>
        <p class="px-4 text-xs text-center text-[var(--muted-text)]">
          No spaces yet.
        </p>
      </div>
    </template>

    <!-- Global Navigation -->
    <div class="mt-auto px-1 space-y-1 pt-4 border-t border-slate-200/80">
       <RouterLink to="/account" class="flex items-center justify-between group rounded-md px-2 py-1.5 text-sm font-medium text-[var(--muted-text)] transition-colors hover:bg-slate-200 hover:text-[var(--ink-color)]" active-class="bg-slate-200 !text-[var(--ink-color)] font-semibold">
          <div class="flex items-center gap-2.5">
             <User class="h-4 w-4 shrink-0 opacity-70 group-hover:opacity-100" />
             <span>Account</span>
          </div>
       </RouterLink>
       <RouterLink to="/settings" class="flex items-center justify-between group rounded-md px-2 py-1.5 text-sm font-medium text-[var(--muted-text)] transition-colors hover:bg-slate-200 hover:text-[var(--ink-color)]" active-class="bg-slate-200 !text-[var(--ink-color)] font-semibold">
          <div class="flex items-center gap-2.5">
             <Settings class="h-4 w-4 shrink-0 opacity-70 group-hover:opacity-100" />
             <span>Settings</span>
          </div>
       </RouterLink>
    </div>
    
  </aside>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue';
import { RouterLink, useRouter, useRoute } from 'vue-router';
import { useSpacesStore } from '../../stores/spaces';
import { usePagesStore } from '../../stores/pages';
import { BookOpen, Plus, Hash, Settings, User, ChevronDown } from 'lucide-vue-next';
import SidebarPageTreeNode from './SidebarPageTreeNode.vue';

const spacesStore = useSpacesStore();
const pagesStore = usePagesStore();
const router = useRouter();
const route = useRoute();

const isSpacesMenuOpen = ref(false);
let menuTimeout: number | undefined;

const emit = defineEmits<{
  (event: 'create-space'): void;
  (event: 'create-page', spaceId: string): void;
}>();

const openSpacesMenu = () => {
  clearTimeout(menuTimeout);
  isSpacesMenuOpen.value = true;
};

const closeSpacesMenu = () => {
  menuTimeout = window.setTimeout(() => {
    isSpacesMenuOpen.value = false;
  }, 150);
};

const toggleSpacesMenu = () => {
  isSpacesMenuOpen.value = !isSpacesMenuOpen.value;
};

const emitCreateSpace = () => {
  closeSpacesMenu();
  emit('create-space');
};

// Fetch tree when active space changes
watch(() => spacesStore.activeSpace, async (space) => {
  if (space && !pagesStore.treeBySpace[space._id]) {
    await pagesStore.fetchTree(space._id);
  }
}, { immediate: true });

onUnmounted(() => {
  clearTimeout(menuTimeout);
});
</script>
