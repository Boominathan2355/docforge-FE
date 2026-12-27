<script setup lang="ts">
export interface BreadcrumbItem {
  label: string;
  to?: string;
}

defineProps<{
  items: BreadcrumbItem[];
}>();
</script>

<template>
  <nav class="breadcrumbs" aria-label="Breadcrumb">
    <ol class="breadcrumbs__list">
      <li v-for="(item, idx) in items" :key="`${item.label}-${idx}`" class="breadcrumbs__item">
        <span v-if="idx > 0" class="breadcrumbs__sep" aria-hidden="true">›</span>
        <RouterLink v-if="item.to && idx < items.length - 1" :to="item.to" class="breadcrumbs__link">
          {{ item.label }}
        </RouterLink>
        <span v-else class="breadcrumbs__current" :aria-current="idx === items.length - 1 ? 'page' : undefined">
          {{ item.label }}
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumbs__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
}

.breadcrumbs__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.breadcrumbs__sep {
  color: var(--muted-text);
}

.breadcrumbs__link {
  color: var(--muted-text);
  text-decoration: none;
  font-weight: 500;
}

.breadcrumbs__link:hover {
  color: var(--accent-color-strong);
  text-decoration: underline;
}

.breadcrumbs__current {
  color: var(--ink-color);
  font-weight: 600;
}
</style>
