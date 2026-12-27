<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PermissionDrawer from '@/components/permissions/PermissionDrawer.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Product, Project } from '@/types';

const route = useRoute();
const auth = useAuthStore();
const workspace = useWorkspaceStore();
const toast = useToast();
const permDrawerOpen = ref<boolean>(false);

const canCreateProduct = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || auth.role === 'ADMIN',
);

const showProductForm = ref<boolean>(false);
const newProductName = ref<string>('');
const newProductDesc = ref<string>('');
const creatingProduct = ref<boolean>(false);

const projectId = computed<string>(() => String(route.params.projectId || workspace.currentProjectId));

const project = computed<Project | undefined>(() =>
  workspace.projects.find((p) => p.id === projectId.value),
);

const projectProducts = computed<Product[]>(() =>
  workspace.products.filter((prod) => prod.projectId === projectId.value),
);

async function submitCreateProduct(): Promise<void> {
  if (!newProductName.value.trim()) {
    toast.push('Product name is required', 'error');
    return;
  }
  creatingProduct.value = true;
  try {
    const created = await workspace.createProduct({
      name: newProductName.value,
      description: newProductDesc.value,
      projectId: projectId.value,
    });
    newProductName.value = '';
    newProductDesc.value = '';
    showProductForm.value = false;
    toast.push(`Product "${created.name}" created`, 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to create product', 'error');
  } finally {
    creatingProduct.value = false;
  }
}

onMounted(() => {
  workspace.selectProject(projectId.value);
  void workspace.loadProjects();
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
      <button
        v-if="canCreateProduct"
        type="button"
        class="btn btn--primary btn--sm"
        @click="showProductForm = !showProductForm"
      >
        {{ showProductForm ? 'Cancel' : '+ New Product' }}
      </button>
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

      <form
        v-if="showProductForm && canCreateProduct"
        class="project-view__create-form card"
        @submit.prevent="submitCreateProduct"
      >
        <input
          v-model="newProductName"
          type="text"
          class="input"
          placeholder="Product name"
          required
        />
        <input
          v-model="newProductDesc"
          type="text"
          class="input"
          placeholder="Description (optional)"
        />
        <button type="submit" class="btn btn--primary btn--sm" :disabled="creatingProduct">
          {{ creatingProduct ? 'Creating…' : 'Create Product' }}
        </button>
      </form>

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
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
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

.project-view__create-form {
  display: grid;
  grid-template-columns: 1fr 1.4fr auto;
  gap: 10px;
  padding: 14px;
  align-items: center;
}

@media (max-width: 720px) {
  .project-view__create-form {
    grid-template-columns: 1fr;
  }
}
</style>
