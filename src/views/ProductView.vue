<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PermissionDrawer from '@/components/permissions/PermissionDrawer.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import type { Product, Project, Space } from '@/types';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const workspace = useWorkspaceStore();
const toast = useToast();
const permDrawerOpen = ref<boolean>(false);

const canCreate = computed<boolean>(
  () => auth.role === 'SUPER_ADMIN' || auth.role === 'ADMIN',
);

const showSpaceForm = ref<boolean>(false);
const newSpaceName = ref<string>('');
const newSpaceDesc = ref<string>('');
const newSpaceCompanyDoc = ref<boolean>(false);
const creatingSpace = ref<boolean>(false);

const showPageForm = ref<boolean>(false);
const newPageTitle = ref<string>('');
const newPageSpaceId = ref<string>('');
const creatingPage = ref<boolean>(false);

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

async function submitCreateSpace(): Promise<void> {
  if (!newSpaceName.value.trim()) {
    toast.push('Space name is required', 'error');
    return;
  }
  creatingSpace.value = true;
  try {
    const created = await workspace.createSpace({
      name: newSpaceName.value,
      description: newSpaceDesc.value,
      productId: newSpaceCompanyDoc.value ? undefined : productId.value,
      isCompanyDoc: newSpaceCompanyDoc.value,
    });
    newSpaceName.value = '';
    newSpaceDesc.value = '';
    newSpaceCompanyDoc.value = false;
    showSpaceForm.value = false;
    toast.push(`Space "${created.name}" created`, 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to create space', 'error');
  } finally {
    creatingSpace.value = false;
  }
}

async function submitCreatePage(): Promise<void> {
  const targetSpaceId = newPageSpaceId.value || productSpaces.value[0]?.id;
  if (!targetSpaceId) {
    toast.push('Create a space first before adding a page', 'error');
    return;
  }
  if (!newPageTitle.value.trim()) {
    toast.push('Page title is required', 'error');
    return;
  }
  creatingPage.value = true;
  try {
    const created = await workspace.createPage({
      title: newPageTitle.value,
      spaceId: targetSpaceId,
      createdBy: auth.user?.name || auth.user?.username || 'User',
    });
    newPageTitle.value = '';
    showPageForm.value = false;
    toast.push(`Page "${created.title}" created`, 'success');
    await router.push(`/projects/${projectId.value}/products/${productId.value}/pages/${created.id}`);
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to create page', 'error');
  } finally {
    creatingPage.value = false;
  }
}

async function openSpace(space: Space): Promise<void> {
  try {
    const nodes = await workspace.loadPageTree(space.id);
    if (nodes.length > 0) {
      await router.push(`/projects/${projectId.value}/products/${productId.value}/pages/${nodes[0].id}`);
      return;
    }
    if (canCreate.value) {
      const created = await workspace.createPage({
        title: `${space.name} Overview`,
        spaceId: space.id,
        createdBy: auth.user?.name || auth.user?.username || 'User',
      });
      await router.push(`/projects/${projectId.value}/products/${productId.value}/pages/${created.id}`);
      return;
    }
    toast.push('No pages in this space yet', 'info');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Unable to open space', 'error');
  }
}

onMounted(() => {
  workspace.selectProject(projectId.value);
  workspace.selectProduct(productId.value);
  void workspace.loadProjects();
  void workspace.loadProducts(projectId.value);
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
      <button
        v-if="canCreate"
        type="button"
        class="btn btn--primary btn--sm"
        @click="showSpaceForm = !showSpaceForm; showPageForm = false"
      >
        {{ showSpaceForm ? 'Cancel' : '+ New Space' }}
      </button>
      <button
        v-if="canCreate && productSpaces.length > 0"
        type="button"
        class="btn btn--sm"
        @click="showPageForm = !showPageForm; showSpaceForm = false; newPageSpaceId = productSpaces[0]?.id || ''"
      >
        {{ showPageForm ? 'Cancel' : '+ New Page' }}
      </button>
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

      <form
        v-if="showSpaceForm && canCreate"
        class="product-view__create-form card"
        @submit.prevent="submitCreateSpace"
      >
        <input
          v-model="newSpaceName"
          type="text"
          class="input"
          placeholder="Space name"
          required
        />
        <input
          v-model="newSpaceDesc"
          type="text"
          class="input"
          placeholder="Description (optional)"
        />
        <label class="product-view__checkbox">
          <input v-model="newSpaceCompanyDoc" type="checkbox" />
          <span>Company-wide doc</span>
        </label>
        <button type="submit" class="btn btn--primary btn--sm" :disabled="creatingSpace">
          {{ creatingSpace ? 'Creating…' : 'Create Space' }}
        </button>
      </form>

      <form
        v-if="showPageForm && canCreate"
        class="product-view__create-form card"
        @submit.prevent="submitCreatePage"
      >
        <input
          v-model="newPageTitle"
          type="text"
          class="input"
          placeholder="Page title"
          required
        />
        <select v-model="newPageSpaceId" class="input" aria-label="Target space">
          <option v-for="space in productSpaces" :key="space.id" :value="space.id">
            {{ space.name }}
          </option>
        </select>
        <button type="submit" class="btn btn--primary btn--sm" :disabled="creatingPage">
          {{ creatingPage ? 'Creating…' : 'Create Page' }}
        </button>
      </form>

      <EmptyState
        v-if="productSpaces.length === 0"
        title="No spaces configured"
        description="Spaces group related pages and access grants."
      />

      <div v-else class="product-view__grid">
        <button
          v-for="space in productSpaces"
          :key="space.id"
          type="button"
          class="product-view__card product-view__card-btn card"
          @click="openSpace(space)"
        >
          <div class="product-view__card-head">
            <strong>{{ space.name }}</strong>
            <span class="chip">{{ space.key }}</span>
          </div>
          <p class="product-view__desc">
            {{ space.description || 'Open page tree and document editor.' }}
          </p>
        </button>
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
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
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

.product-view__create-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 14px;
  align-items: center;
}

.product-view__create-form .input {
  flex: 1 1 200px;
}

.product-view__checkbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--ink-color);
  cursor: pointer;
}

.product-view__card-btn {
  text-align: left;
  cursor: pointer;
  background: var(--surface-color);
  font: inherit;
}
</style>
