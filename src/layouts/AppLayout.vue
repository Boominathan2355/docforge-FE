<script setup lang="ts">
import SidebarNav from '@/components/shell/SidebarNav.vue';
import TopBar from '@/components/shell/TopBar.vue';
import type { BreadcrumbItem } from '@/components/shell/Breadcrumbs.vue';

withDefaults(
  defineProps<{
    showTree?: boolean;
    breadcrumbs?: BreadcrumbItem[];
    title?: string;
  }>(),
  {
    showTree: false,
    breadcrumbs: undefined,
    title: '',
  },
);
</script>

<template>
  <div class="app-layout" :class="{ 'app-layout--three-pane': showTree }">
    <aside class="app-layout__sidebar" aria-label="Workspace navigation">
      <slot name="sidebar">
        <SidebarNav />
      </slot>
    </aside>

    <aside v-if="showTree" class="app-layout__tree" aria-label="Page tree">
      <slot name="tree" />
    </aside>

    <div class="app-layout__main">
      <header class="app-layout__topbar">
        <slot name="topbar">
          <TopBar :breadcrumbs="breadcrumbs" :title="title">
            <template #actions>
              <slot name="topbar-actions" />
            </template>
          </TopBar>
        </slot>
      </header>
      <main class="app-layout__content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  height: 100vh;
  overflow: hidden;
  background: var(--bg-color);
}

.app-layout--three-pane {
  grid-template-columns: 224px 248px minmax(0, 1fr);
}

.app-layout__sidebar {
  background: var(--surface-subtle);
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
}

.app-layout__tree {
  background: var(--panel-color);
  border-right: 1px solid var(--border-color);
  overflow-y: auto;
}

.app-layout__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  overflow: hidden;
}

.app-layout__topbar {
  background: var(--panel-color);
  border-bottom: 1px solid var(--border-color);
}

.app-layout__content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

@media (max-width: 1100px) {
  .app-layout--three-pane {
    grid-template-columns: 224px minmax(0, 1fr);
  }
  .app-layout__tree {
    display: none;
  }
}

@media (max-width: 900px) {
  .app-layout,
  .app-layout--three-pane {
    grid-template-columns: minmax(0, 1fr);
  }
  .app-layout__sidebar {
    display: none;
  }
}
</style>
