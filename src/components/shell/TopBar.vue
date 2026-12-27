<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Breadcrumbs, { type BreadcrumbItem } from './Breadcrumbs.vue';
import UserMenu from './UserMenu.vue';

const props = defineProps<{
  breadcrumbs?: BreadcrumbItem[];
  title?: string;
}>();

const route = useRoute();

const resolvedBreadcrumbs = computed<BreadcrumbItem[]>(() => {
  if (props.breadcrumbs && props.breadcrumbs.length > 0) {
    return props.breadcrumbs;
  }
  const routeName = String(route.name || 'workspace');
  return [
    { label: 'DocForge', to: '/dashboard' },
    { label: props.title || routeName.replace(/-/g, ' ') },
  ];
});
</script>

<template>
  <div class="top-bar">
    <div class="top-bar__left">
      <Breadcrumbs :items="resolvedBreadcrumbs" />
    </div>
    <div class="top-bar__right">
      <slot name="actions" />
      <UserMenu />
    </div>
  </div>
</template>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 18px;
  min-height: 50px;
}

.top-bar__left {
  min-width: 0;
  display: flex;
  align-items: center;
}

.top-bar__right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
</style>
