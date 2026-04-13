<template>
  <nav aria-label="Breadcrumb" class="breadcrumb-nav">
    <ol class="flex flex-wrap items-center gap-2 text-sm text-gray-500">
      <li>
        <router-link :to="`/space/${spaceId}`" class="hover:text-blue-600 focus:outline-none focus:underline" title="Space">
          Space
        </router-link>
      </li>
      <li v-for="(crumb, index) in breadcrumbs" :key="crumb.id" class="flex items-center gap-2">
        <span class="text-gray-400">&gt;</span>
        <router-link
          :to="`/space/${spaceId}/page/${crumb.id}`"
          class="hover:text-blue-600 focus:outline-none focus:underline truncate max-w-[200px]"
          :class="{ 'font-semibold text-gray-800': index === breadcrumbs.length - 1 }"
          :aria-current="index === breadcrumbs.length - 1 ? 'page' : undefined"
        >
          {{ crumb.title || `Page ${crumb.id.substring(crumb.id.length - 4)}` }}
        </router-link>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  spaceId: string;
  page: {
    _id: string;
    title: string;
    path?: string;
  };
  pageTitles?: Record<string, string>;
}>();

const breadcrumbs = computed(() => {
  if (!props.page) return [];

  const pathParts = props.page.path
    ? props.page.path.split(',').filter(Boolean)
    : [];

  const items = pathParts.map(id => ({
    id,
    title: props.pageTitles?.[id] || ''
  }));

  items.push({
    id: props.page._id,
    title: props.page.title
  });

  return items;
});
</script>
