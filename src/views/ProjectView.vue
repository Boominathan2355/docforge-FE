<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PermissionDrawer from '@/components/permissions/PermissionDrawer.vue';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Product, Project } from '@/types';

const route = useRoute();
const workspace = useWorkspaceStore();
const permDrawerOpen = ref<boolean>(false);

const projectId = computed<string>(() => String(route.params.projectId || workspace.currentProjectId));

const project = computed<Project | undefined>(() =>
  workspace.projects.find((p) => p.id === projectId.value),
);

const projectProducts = computed<Product[]>(() =>
  workspace.products.filter((prod) => prod.projectId === projectId.value),
);

onMounted(() => {
  workspace.selectProject(projectId.value);
  void workspace.loadProducts(projectId.value);
});
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: project?.name || projectId },
    ]"
  >
    <template #topbar-actions>
      <button type="button" class="btn btn--sm" @click="permDrawerOpen = true">
        Project Permissions
      </button>
    </template>

    <div class="project-view">
      <header class="project-view__header card">
        <div>
          <h1 class="project-view__title">{{ project?.name || 'Project Workspace' }}</h1>
          <p class="project-view__desc">{{ project?.description || 'Product documentation hierarchy.' }}</p>
        </div>
        <span class="chip chip--accent">{{ projectProducts.length }} products</span>
      </header>

      <EmptyState
        v-if="projectProducts.length === 0"
        title="No products in this project"
        description="Products organize documentation spaces and page trees."
      />

      <div v-else class="project-view__grid">
        <RouterLink
          v-for="product in projectProducts"
          :key="product.id"
          :to="`/projects/${projectId}/products/${product.id}`"
          class="project-view__card card"
          @click="workspace.selectProduct(product.id)"
        >
          <strong>{{ product.name }}</strong>
          <p class="project-view__desc">{{ product.description || 'Open product spaces' }}</p>
          <span class="project-view__cta">Open spaces ›</span>
        </RouterLink>
      </div>
    </div>

    <PermissionDrawer
      :open="permDrawerOpen"
      :resource-id="projectId"
      resource-type="project"
      @close="permDrawerOpen = false"
    />
  </AppLayout>
</template>

<style scoped>
.project-view {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 1080px;
}

.project-view__header {
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.project-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.project-view__desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--muted-text);
}

.project-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.project-view__card {
  padding: 16px;
  text-decoration: none;
  color: var(--ink-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.project-view__card:hover {
  border-color: var(--accent-color);
}

.project-view__cta {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--accent-color-strong);
}
</style>
