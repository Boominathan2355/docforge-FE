<template>
  <div class="layout-container">
    <!-- Topbar (Fixed) -->
    <header class="topbar">
      <div class="logo flex items-center gap-4">
        <router-link to="/">DocForge Wiki</router-link>
        <span class="text-white/30">|</span>
        <router-link to="/spaces" class="text-sm font-semibold text-white/90 hover:text-white transition">Spaces</router-link>
      </div>
      <div class="topbar-actions flex items-center gap-4">
        <button 
          v-if="currentSpaceId" 
          @click="openCreateModal"
          class="bg-blue-500 hover:bg-blue-600 text-white text-sm font-bold py-1.5 px-4 rounded shadow-sm transition"
        >
          Create
        </button>
        <span class="text-sm font-medium">{{ authStore.user?.name || 'User Profile' }}</span>
        <button @click="logout" class="btn-logout">Logout</button>
      </div>
    </header>

    <div class="main-wrapper">
      <!-- Left Sidebar (Page Tree) -->
      <aside v-if="currentSpaceId" class="sidebar bg-slate-50 border-r border-slate-200" :class="{ 'sidebar-collapsed': isCollapsed }">     
        <div class="sidebar-controls flex items-center justify-between p-2 border-b border-slate-200">
          <router-link v-show="!isCollapsed" to="/spaces" class="text-xs font-medium text-slate-500 hover:text-blue-600 px-2">&larr; All spaces</router-link>
          <button @click="toggleSidebar" class="btn-toggle p-1 rounded hover:bg-slate-200 transition text-slate-500 ml-auto">
            {{ isCollapsed ? '>>' : '<<' }}
          </button>
        </div>
        <div class="sidebar-content p-4" v-show="!isCollapsed">
          <div class="flex items-center justify-between mb-4">
            <h3 class="space-title text-sm font-bold text-slate-800 uppercase tracking-wider mb-0">Pages</h3>
            <button @click="openCreateModal" class="flex items-center justify-center h-6 w-6 rounded bg-slate-200 text-slate-600 hover:bg-blue-100 hover:text-blue-600 transition" title="Create root page">
              +
            </button>
          </div>
          <PageTree :space-id="currentSpaceId" />
        </div>
      </aside>

      <!-- Main Content Area -->
      <main class="content-area bg-white">
        <router-view />
      </main>
    </div>

    <!-- Global Create Page Modal -->
    <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-900/5">
        <h3 class="text-lg font-semibold text-slate-900 mb-4">Create Root Page</h3>
        <form @submit.prevent="submitCreatePage">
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
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import { usePagesStore } from '../../stores/pages';
import PageTree from '../tree/PageTree.vue';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const pagesStore = usePagesStore();

const isCollapsed = ref(false);

const currentSpaceId = computed(() => {
  return route.params.spaceId as string | undefined;
});

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
};

const logout = async () => {
  await authStore.logout();
  router.push('/login');
};

// Create Modal Logic
const isModalOpen = ref(false);
const newPageTitle = ref('');

const openCreateModal = () => {
  newPageTitle.value = '';
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  newPageTitle.value = '';
};

const submitCreatePage = async () => {
  const title = newPageTitle.value.trim();
  if (!title || !currentSpaceId.value) return;

  const payload = { title };
  const page = await pagesStore.createPage(currentSpaceId.value, payload);
  closeModal();
  await router.push(`/space/${currentSpaceId.value}/page/${page._id}`);
};
</script>

<style scoped>
.layout-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  background-color: #ffffff;
  color: #172b4d;
}

/* Fixed Topbar */
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 56px;
  background-color: #0747a6;
  color: #ffffff;
  padding: 0 16px;
  flex-shrink: 0;
  z-index: 100;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.logo a {
  color: #ffffff;
  text-decoration: none;
  font-weight: 600;
  font-size: 1.2rem;
}

.btn-logout {
  background: white;
  color: #0747a6;
  border: none;
  padding: 4px 12px;
  border-radius: 3px;
  cursor: pointer;
  font-weight: 500;
}
.btn-logout:hover {
  background: #f4f5f7;
}

/* Main Layout Wrapper */
.main-wrapper {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* Sidebar Styling */
.sidebar {
  width: 260px;
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease;
  flex-shrink: 0;
}

.sidebar-collapsed {
  width: 48px;
}

.sidebar-content {
  flex: 1;
  overflow-y: auto;
}

/* Scrollable Content Area */
.content-area {
  flex: 1;
  overflow-y: auto;
  padding: 32px 48px;
}

/* Scrollbar Tweaks */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
}
::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.15);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.25);
}
</style>
