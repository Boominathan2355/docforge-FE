<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PermissionDrawer from '@/components/permissions/PermissionDrawer.vue';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Product, Project, Space } from '@/types';

const route = useRoute();
const workspace = useWorkspaceStore();
const permDrawerOpen = ref<boolean>(false);

const projectId = computed<string>(() => String(route.params.projectId || workspace.currentProjectId));
const productId = computed<string>(() => String(route.params.productId || workspace.currentProductId));

const project = computed<Project | undefined>(() =>
  workspace.projects.find((p) => p.id === projectId.value),
);

const product = computed<Product | undefined>(() =>
  workspace.products.find((p) => p.id === productId.value),
);

const productSpaces = computed<Space[]>(() =>
  workspace.spaces.filter((s) => !s.productId || s.productId === productId.value),
);

onMounted(() => {
  workspace.selectProject(projectId.value);
  workspace.selectProduct(productId.value);
  void workspace.loadSpaces();
});
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: project?.name || projectId, to: `/projects/${projectId}` },
      { label: product?.name || productId },
    ]"
  >
    <template #topbar-actions>
      <button type="button" class="btn btn--sm" @click="permDrawerOpen = true">
        Product Permissions
      </button>
    </template>

    <div class="product-view">
      <header class="product-view__header card">
        <div>
          <h1 class="product-view__title">{{ product?.name || 'Product Spaces' }}</h1>
          <p class="product-view__desc">{{ product?.description || 'Documentation spaces for this product.' }}</p>
        </div>
        <span class="chip chip--accent">{{ productSpaces.length }} spaces</span>
      </header>

      <EmptyState
        v-if="productSpaces.length === 0"
        title="No spaces configured"
        description="Spaces group related pages and access grants."
      />

      <div v-else class="product-view__grid">
        <RouterLink
          v-for="space in productSpaces"
          :key="space.id"
          :to="`/projects/${projectId}/products/${productId}/pages/pg-rbac`"
          class="product-view__card card"
        >
          <div class="product-view__card-head">
            <strong>{{ space.name }}</strong>
            <span class="chip">{{ space.key }}</span>
          </div>
          <p class="product-view__desc">
            {{ space.description || 'Open page tree and document editor.' }}
          </p>
        </RouterLink>
      </div>
    </div>

    <PermissionDrawer
      :open="permDrawerOpen"
      :resource-id="productId"
      resource-type="product"
      :chain="[
        { type: 'product', id: productId },
        { type: 'project', id: projectId },
      ]"
      @close="permDrawerOpen = false"
    />
  </AppLayout>
</template>

<style scoped>
.product-view {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 1080px;
}

.product-view__header {
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.product-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.product-view__desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--muted-text);
}

.product-view__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.product-view__card {
  padding: 16px;
  text-decoration: none;
  color: var(--ink-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.product-view__card:hover {
  border-color: var(--accent-color);
}

.product-view__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
</style>
