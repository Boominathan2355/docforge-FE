<template>
  <div>
    <section class="max-w-5xl mx-auto mt-6 space-y-12">
      <header class="flex items-center gap-4">
        <div class="h-16 w-16 bg-gradient-to-br from-[var(--accent-soft-strong)] to-[var(--accent-color)] rounded-2xl flex items-center justify-center text-white shadow-sm ring-1 ring-black/5">
          <GalleryVerticalEnd class="w-8 h-8" />
        </div>
        <div>
          <h1 class="text-3xl font-bold tracking-tight text-slate-900 font-serif-display">DocForge Overview</h1>
          <p class="mt-1 text-sm text-[var(--muted-text)] font-medium">Manage and explore all organizational knowledge spaces here.</p>
        </div>
      </header>

      <article class="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div class="relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-white p-5 shadow-sm hover:shadow-md transition">
          <p class="text-xs uppercase tracking-wider text-[var(--muted-text)] font-bold">Total Spaces</p>
          <div class="mt-3 flex items-center gap-4">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Folders class="w-5 h-5" />
            </div>
            <p class="text-3xl font-bold tracking-tight text-slate-800">{{ spacesStore.spaces.length }}</p>
          </div>
        </div>

        <div class="relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-white p-5 shadow-sm hover:shadow-md transition">
          <p class="text-xs uppercase tracking-wider text-[var(--muted-text)] font-bold">Team Members</p>
          <div class="mt-3 flex items-center gap-4">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users class="w-5 h-5" />
            </div>
            <p class="text-3xl font-bold tracking-tight text-slate-800">{{ totalMemberEntries }}</p>
          </div>
        </div>

        <div class="relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-white p-5 shadow-sm hover:shadow-md transition md:col-span-2 flex flex-col justify-center bg-slate-50/50">
           <p class="text-sm text-[var(--muted-text)]">
             <span class="font-semibold text-slate-800">DocForge</span> is optimized for your team's knowledge sharing. Use the search bar above to jump instantly into any page across all your spaces.
           </p>
        </div>
      </article>

      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <LayoutDashboard class="w-4 h-4 text-slate-400" />
            <h2 class="text-lg font-semibold tracking-tight text-slate-800">Recent Spaces</h2>
          </div>
          <span class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {{ filteredSpaces.length }} visible
          </span>
        </div>

        <div v-if="filteredSpaces.length" class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <RouterLink
            v-for="space in filteredSpaces"
            :key="space._id"
            :to="`/space/${space._id}`"
            class="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[var(--accent-color)]/30 hover:shadow-md cursor-pointer"
          >
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500 group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent-color)] transition-colors">
                  <Hash class="w-5 h-5 shadow-sm" />
                </div>
                <div>
                  <h3 class="text-base font-semibold text-slate-800 truncate" :title="space.name">{{ space.name }}</h3>
                  <div class="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                    <span class="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">{{ space.key }}</span>
                  </div>
                </div>
              </div>
            </div>

            <p class="mt-4 flex-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {{ space.description || 'A collaborative workspace for the ' + space.name + ' team to share and discover knowledge.' }}
            </p>

            <div class="mt-6 flex items-center gap-4 text-xs font-semibold text-[var(--accent-color)]">
              <span class="flex items-center gap-1">
                Enter Space <ArrowRight class="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </RouterLink>
        </div>

        <div v-else class="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-16 text-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm mb-4">
             <Telescope class="w-6 h-6 text-slate-400" />
          </div>
          <h3 class="text-sm font-semibold text-slate-800">No matching spaces</h3>
          <p class="mt-1 text-sm text-slate-500">We couldn't find any spaces matching "{{ searchTerm }}".</p>
        </div>
      </div>
    </section>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';

import { useSpacesStore } from '../stores/spaces';
import { Users, Folders, Hash, GalleryVerticalEnd, LayoutDashboard, ArrowRight, Telescope } from 'lucide-vue-next';

const spacesStore = useSpacesStore();
const searchTerm = ref('');

onMounted(() => {
  void spacesStore.fetchSpaces();
});

const filteredSpaces = computed(() => {
  const query = searchTerm.value.trim().toLowerCase();
  if (!query) {
    return spacesStore.spaces;
  }

  return spacesStore.spaces.filter((space) => {
    return (
      space.name.toLowerCase().includes(query)
      || space.key.toLowerCase().includes(query)
      || (space.description && space.description.toLowerCase().includes(query))
    );
  });
});

const totalMemberEntries = computed(() => {
  return spacesStore.spaces.reduce((total, space) => total + space.members.length, 0);
});

const handleSearch = (value: string) => {
  searchTerm.value = value;
};
</script>
