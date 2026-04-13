<template>
  <header class="border-b border-[var(--border-color)] bg-white/95 backdrop-blur-md sticky top-0 z-10 rounded-tr-2xl pt-2">
    <div class="mx-auto flex h-14 items-center justify-between gap-4 px-6 md:px-8">
      <div class="flex items-center justify-start gap-6">
        <h1 class="text-lg font-bold tracking-tight text-[var(--ink-color)] font-serif-display">{{ title }}</h1>
      </div>

      <div class="flex flex-1 justify-end gap-3 md:gap-6 items-center">
        <div class="hidden w-full max-w-sm md:block relative text-slate-500">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
          <input
            v-model="localSearchTerm"
            type="text"
            placeholder="Search pages..."
            class="w-full rounded-md bg-slate-100 pl-9 pr-4 py-1.5 text-sm text-[var(--ink-color)] placeholder-slate-400 outline-none transition focus:bg-white focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] border border-transparent shadow-inner"
          />
        </div>

        <div class="flex items-center gap-4">
          <div class="hidden md:flex items-center gap-2">
            <div class="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-sm font-semibold text-slate-700 uppercase">
              {{ authStore.user?.name?.charAt(0) || 'U' }}
            </div>
            <div class="flex flex-col">
              <span class="text-xs font-semibold leading-none">{{ authStore.user?.name || 'Unknown' }}</span>
              <span class="text-[10px] text-slate-400 leading-none">Member</span>
            </div>
          </div>
          <button
            type="button"
            class="group flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            @click="handleLogout"
            title="Logout"
          >
            <LogOut class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import { Search, LogOut } from 'lucide-vue-next';

interface Props {
  title: string;
  searchTerm?: string;
}

const props = withDefaults(defineProps<Props>(), {
  searchTerm: '',
});

const emit = defineEmits<{
  (event: 'update:searchTerm', value: string): void;
}>();

const router = useRouter();
const authStore = useAuthStore();
const localSearchTerm = ref(props.searchTerm);

watch(
  () => props.searchTerm,
  (value) => {
    localSearchTerm.value = value;
  },
);

watch(localSearchTerm, (value) => {
  emit('update:searchTerm', value);
});

const handleLogout = () => {
  void authStore.logout();
  void router.push('/login');
};
</script>
