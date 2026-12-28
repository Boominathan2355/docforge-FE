<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonLoader from '@/components/common/SkeletonLoader.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import PermissionGrantForm, { type GrantUserOption } from '@/components/permissions/PermissionGrantForm.vue';
import PermissionGrantList from '@/components/permissions/PermissionGrantList.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import { usePermissionsStore, type NewPermissionGrant } from '@/stores/permissions.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { apiFetch } from '@/utils/api-client';
import type { GlobalRole, PermissionGrant, Product, Project, ResourceType, Space } from '@/types';

const auth = useAuthStore();
const workspace = useWorkspaceStore();
const permissions = usePermissionsStore();
const toast = useToast();

const activeScope = ref<ResourceType>('project');
const selectedProjectId = ref<string>('');
const selectedProductId = ref<string>('');
const selectedSpaceId = ref<string>('');
const selectedPageId = ref<string>('');

const loadingTree = ref<boolean>(false);
const loadingGrants = ref<boolean>(false);
const userOptions = ref<Array<GrantUserOption & { role?: GlobalRole }>>([]);

const filteredProducts = computed<Product[]>(() =>
  selectedProjectId.value
    ? workspace.products.filter((p) => String(p.projectId) === String(selectedProjectId.value))
    : workspace.products,
);

const filteredSpaces = computed<Space[]>(() =>
  selectedProductId.value
    ? workspace.spaces.filter(
        (s) => s.isCompanyDoc || !s.productId || String(s.productId) === String(selectedProductId.value),
      )
    : workspace.spaces,
);

const flatPages = computed(() => workspace.getFlatPages());

const selectedProject = computed<Project | undefined>(() =>
  workspace.projects.find((p) => p.id === selectedProjectId.value),
);
const selectedProduct = computed<Product | undefined>(() =>
  filteredProducts.value.find((p) => p.id === selectedProductId.value),
);
const selectedSpace = computed<Space | undefined>(() =>
  filteredSpaces.value.find((s) => s.id === selectedSpaceId.value),
);
const selectedPage = computed(() =>
  flatPages.value.find((pg) => pg.id === selectedPageId.value),
);

const activeTargetId = computed<string>(() => {
  if (activeScope.value === 'project') return selectedProjectId.value;
  if (activeScope.value === 'product') return selectedProductId.value;
  if (activeScope.value === 'space') return selectedSpaceId.value;
  return selectedPageId.value;
});

const activeTargetLabel = computed<string>(() => {
  if (activeScope.value === 'project') return selectedProject.value?.name || 'No project selected';
  if (activeScope.value === 'product') return selectedProduct.value?.name || 'No product selected';
  if (activeScope.value === 'space') return selectedSpace.value?.name || 'No space selected';
  return selectedPage.value?.title || 'No page selected';
});

const subjectLabels = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {};
  for (const u of userOptions.value) {
    map[u.id] = u.username ? `${u.name} (${u.username})` : u.name;
  }
  return map;
});

const activeGrants = computed<PermissionGrant[]>(() =>
  activeTargetId.value ? permissions.grantsByResource[activeTargetId.value] || [] : [],
);

interface InheritedGrantEntry {
  sourceLevel: ResourceType;
  sourceName: string;
  grant: PermissionGrant;
}

const inheritedGrants = computed<InheritedGrantEntry[]>(() => {
  const entries: InheritedGrantEntry[] = [];
  const scopeOrder: ResourceType[] = ['project', 'product', 'space', 'page'];
  const currentIdx = scopeOrder.indexOf(activeScope.value);

  if (currentIdx > 0 && selectedProjectId.value) {
    for (const g of permissions.grantsByResource[selectedProjectId.value] || []) {
      entries.push({
        sourceLevel: 'project',
        sourceName: selectedProject.value?.name || 'Project',
        grant: g,
      });
    }
  }
  if (currentIdx > 1 && selectedProductId.value) {
    for (const g of permissions.grantsByResource[selectedProductId.value] || []) {
      entries.push({
        sourceLevel: 'product',
        sourceName: selectedProduct.value?.name || 'Product',
        grant: g,
      });
    }
  }
  if (currentIdx > 2 && selectedSpaceId.value) {
    for (const g of permissions.grantsByResource[selectedSpaceId.value] || []) {
      entries.push({
        sourceLevel: 'space',
        sourceName: selectedSpace.value?.name || 'Space',
        grant: g,
      });
    }
  }
  return entries;
});

async function loadInitialWorkspace(): Promise<void> {
  await Promise.all([
    workspace.loadProjects(),
    workspace.loadProducts(),
    workspace.loadSpaces(),
  ]);

  if (!selectedProjectId.value && workspace.projects.length > 0) {
    selectedProjectId.value = workspace.projects[0].id;
  }

  if (auth.role === 'SUPER_ADMIN') {
    try {
      const data = await apiFetch<{
        users?: Array<GrantUserOption & { _id?: string; role?: GlobalRole }>;
      }>('/api/admin/users', { silentAuthRedirect: true });
      if (Array.isArray(data.users)) {
        // Super Admins have default full access and do not require explicit grants
        userOptions.value = data.users
          .filter((u) => String(u.role || '').toUpperCase() !== 'SUPER_ADMIN')
          .map((u) => ({
            id: u.id || String(u._id || ''),
            username: u.username,
            name: u.name,
            role: u.role,
          }));
      }
    } catch {
      // Fallback to manual subject ID entry
    }
  }
}

// Cascade: Project -> Product
watch(
  [selectedProjectId, () => workspace.products],
  () => {
    const valid = filteredProducts.value.some((p) => p.id === selectedProductId.value);
    if (!valid) {
      selectedProductId.value = filteredProducts.value[0]?.id || '';
    }
  },
  { immediate: true },
);

// Cascade: Product -> Space
watch(
  [selectedProductId, () => workspace.spaces],
  () => {
    const valid = filteredSpaces.value.some((s) => s.id === selectedSpaceId.value);
    if (!valid) {
      selectedSpaceId.value = filteredSpaces.value[0]?.id || '';
    }
  },
  { immediate: true },
);

// Cascade: Space -> Page Tree
watch(
  selectedSpaceId,
  async (nextSpaceId) => {
    if (!nextSpaceId) {
      selectedPageId.value = '';
      return;
    }
    loadingTree.value = true;
    try {
      await workspace.loadPageTree(nextSpaceId);
      const valid = flatPages.value.some((pg) => pg.id === selectedPageId.value);
      if (!valid) {
        selectedPageId.value = flatPages.value[0]?.id || '';
      }
    } finally {
      loadingTree.value = false;
    }
  },
  { immediate: true },
);

async function refreshHierarchyGrants(): Promise<void> {
  const targets: Array<{ type: ResourceType; id: string }> = [];
  if (selectedProjectId.value) targets.push({ type: 'project', id: selectedProjectId.value });
  if (selectedProductId.value) targets.push({ type: 'product', id: selectedProductId.value });
  if (selectedSpaceId.value) targets.push({ type: 'space', id: selectedSpaceId.value });
  if (selectedPageId.value) targets.push({ type: 'page', id: selectedPageId.value });

  if (targets.length === 0) return;
  loadingGrants.value = true;
  try {
    await Promise.all(targets.map((t) => permissions.loadGrants(t.id, t.type)));
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to load permissions', 'error');
  } finally {
    loadingGrants.value = false;
  }
}

watch(
  [activeScope, selectedProjectId, selectedProductId, selectedSpaceId, selectedPageId],
  () => {
    void refreshHierarchyGrants();
  },
  { immediate: true },
);

async function handleAddGrant(grant: NewPermissionGrant): Promise<void> {
  if (!activeTargetId.value) return;
  try {
    await permissions.addGrant(activeTargetId.value, {
      ...grant,
      resourceType: activeScope.value,
    });
    toast.push(`Permission saved on ${activeScope.value}`, 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to save permission grant', 'error');
  }
}

async function handleUpdateGrant(grant: PermissionGrant): Promise<void> {
  if (!activeTargetId.value) return;
  try {
    await permissions.addGrant(activeTargetId.value, {
      subjectType: grant.subjectType,
      subjectId: grant.subjectId,
      resourceType: grant.resourceType,
      role: grant.role,
      effect: grant.effect,
    });
    toast.push('Permission updated', 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to update permission', 'error');
  }
}

async function handleRemoveGrant(grantId: string): Promise<void> {
  if (!activeTargetId.value) return;
  try {
    await permissions.removeGrant(activeTargetId.value, grantId);
    toast.push('Permission grant revoked', 'info');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to revoke permission', 'error');
  }
}

onMounted(() => {
  void loadInitialWorkspace();
});
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: 'Admin', to: '/admin' },
      { label: 'Permissions' },
    ]"
  >
    <div class="permissions-view">
      <header class="permissions-view__head card">
        <div>
          <h1 class="permissions-view__title">Dynamic Role &amp; Access Flow</h1>
          <p class="permissions-view__desc">
            Navigate Project › Product › Space › Page dynamically. Select any level to update Viewer, Editor, or Admin grants and inspect inherited access.
          </p>
        </div>
        <span class="chip chip--accent">Super Admin: Default Full Access</span>
      </header>

      <section class="permissions-flow" aria-label="Hierarchy flow selector">
        <div
          class="permissions-flow__step card"
          :class="{ 'permissions-flow__step--active': activeScope === 'project' }"
        >
          <div class="permissions-flow__step-head">
            <span class="chip">1. Project</span>
            <button
              type="button"
              class="btn btn--sm"
              :class="{ 'btn--primary': activeScope === 'project' }"
              @click="activeScope = 'project'"
            >
              {{ activeScope === 'project' ? 'Editing' : 'Manage' }}
            </button>
          </div>
          <select
            v-model="selectedProjectId"
            class="field-select"
            aria-label="Select project"
            @change="activeScope = 'project'"
          >
            <option v-if="workspace.projects.length === 0" value="">No projects</option>
            <option v-for="proj in workspace.projects" :key="proj.id" :value="proj.id">
              {{ proj.name }}
            </option>
          </select>
        </div>

        <span class="permissions-flow__arrow" aria-hidden="true">›</span>

        <div
          class="permissions-flow__step card"
          :class="{ 'permissions-flow__step--active': activeScope === 'product' }"
        >
          <div class="permissions-flow__step-head">
            <span class="chip">2. Product</span>
            <button
              type="button"
              class="btn btn--sm"
              :class="{ 'btn--primary': activeScope === 'product' }"
              :disabled="filteredProducts.length === 0"
              @click="activeScope = 'product'"
            >
              {{ activeScope === 'product' ? 'Editing' : 'Manage' }}
            </button>
          </div>
          <select
            v-model="selectedProductId"
            class="field-select"
            aria-label="Select product"
            :disabled="filteredProducts.length === 0"
            @change="activeScope = 'product'"
          >
            <option v-if="filteredProducts.length === 0" value="">No products</option>
            <option v-for="prod in filteredProducts" :key="prod.id" :value="prod.id">
              {{ prod.name }}
            </option>
          </select>
        </div>

        <span class="permissions-flow__arrow" aria-hidden="true">›</span>

        <div
          class="permissions-flow__step card"
          :class="{ 'permissions-flow__step--active': activeScope === 'space' }"
        >
          <div class="permissions-flow__step-head">
            <span class="chip">3. Space</span>
            <button
              type="button"
              class="btn btn--sm"
              :class="{ 'btn--primary': activeScope === 'space' }"
              :disabled="filteredSpaces.length === 0"
              @click="activeScope = 'space'"
            >
              {{ activeScope === 'space' ? 'Editing' : 'Manage' }}
            </button>
          </div>
          <select
            v-model="selectedSpaceId"
            class="field-select"
            aria-label="Select space"
            :disabled="filteredSpaces.length === 0"
            @change="activeScope = 'space'"
          >
            <option v-if="filteredSpaces.length === 0" value="">No spaces</option>
            <option v-for="spc in filteredSpaces" :key="spc.id" :value="spc.id">
              {{ spc.name }} ({{ spc.key }})
            </option>
          </select>
        </div>

        <span class="permissions-flow__arrow" aria-hidden="true">›</span>

        <div
          class="permissions-flow__step card"
          :class="{ 'permissions-flow__step--active': activeScope === 'page' }"
        >
          <div class="permissions-flow__step-head">
            <span class="chip">4. Page</span>
            <button
              type="button"
              class="btn btn--sm"
              :class="{ 'btn--primary': activeScope === 'page' }"
              :disabled="flatPages.length === 0"
              @click="activeScope = 'page'"
            >
              {{ activeScope === 'page' ? 'Editing' : 'Manage' }}
            </button>
          </div>
          <select
            v-model="selectedPageId"
            class="field-select"
            aria-label="Select page"
            :disabled="loadingTree || flatPages.length === 0"
            @change="activeScope = 'page'"
          >
            <option v-if="loadingTree" value="">Loading pages…</option>
            <option v-else-if="flatPages.length === 0" value="">No pages</option>
            <option v-for="pg in flatPages" :key="pg.id" :value="pg.id">
              {{ '— '.repeat(pg.depth || 0) }}{{ pg.title }}
            </option>
          </select>
        </div>
      </section>

      <EmptyState
        v-if="!activeTargetId"
        title="No target selected"
        description="Select or create a resource in the hierarchy flow above to configure access."
      />

      <div v-else class="permissions-view__grid">
        <div class="permissions-view__col">
          <div class="permissions-view__target-bar card">
            <span class="chip chip--accent">{{ activeScope.toUpperCase() }}</span>
            <strong>{{ activeTargetLabel }}</strong>
          </div>
          <h2 class="permissions-view__subhead">Grant or Update Role Access</h2>
          <PermissionGrantForm
            :resource-type="activeScope"
            :users="userOptions"
            @submit="handleAddGrant"
          />
        </div>

        <div class="permissions-view__col">
          <h2 class="permissions-view__subhead">
            Direct Grants ({{ activeGrants.length }})
          </h2>
          <SkeletonLoader v-if="loadingGrants" :lines="2" />
          <PermissionGrantList
            v-else
            :grants="activeGrants"
            :can-manage="true"
            :subject-labels="subjectLabels"
            @update="handleUpdateGrant"
            @remove="handleRemoveGrant"
          />

          <template v-if="inheritedGrants.length > 0">
            <h2 class="permissions-view__subhead permissions-view__subhead--spaced">
              Inherited from Parent Levels ({{ inheritedGrants.length }})
            </h2>
            <div class="permissions-inherited">
              <div
                v-for="item in inheritedGrants"
                :key="`${item.sourceLevel}-${item.grant.id}`"
                class="permissions-inherited__row card"
              >
                <div class="permissions-inherited__left">
                  <span class="chip">{{ item.grant.subjectType }}</span>
                  <strong>{{ subjectLabels[item.grant.subjectId] || item.grant.subjectId }}</strong>
                </div>
                <div class="permissions-inherited__right">
                  <span class="chip">from {{ item.sourceLevel }}: {{ item.sourceName }}</span>
                  <RoleBadge :role="item.grant.role" />
                  <span class="chip" :class="{ 'chip--accent': item.grant.effect === 'allow' }">
                    {{ item.grant.effect.toUpperCase() }}
                  </span>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.permissions-view {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.permissions-view__head {
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.permissions-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.permissions-view__desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--muted-text);
}

.permissions-flow {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr auto 1fr;
  gap: 10px;
  align-items: center;
}

.permissions-flow__step {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.permissions-flow__step--active {
  border-color: var(--accent-color);
  background: var(--surface-subtle);
}

.permissions-flow__step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.permissions-flow__arrow {
  font-size: 18px;
  font-weight: 700;
  color: var(--muted-text);
  text-align: center;
}

.permissions-view__grid {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(320px, 1.35fr);
  gap: 16px;
  align-items: start;
}

.permissions-view__col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.permissions-view__target-bar {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
}

.permissions-view__subhead {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.permissions-view__subhead--spaced {
  margin-top: 8px;
}

.permissions-inherited {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.permissions-inherited__row {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.permissions-inherited__left,
.permissions-inherited__right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
}

@media (max-width: 1100px) {
  .permissions-flow {
    grid-template-columns: 1fr 1fr;
  }
  .permissions-flow__arrow {
    display: none;
  }
}

@media (max-width: 900px) {
  .permissions-flow,
  .permissions-view__grid {
    grid-template-columns: 1fr;
  }
}
</style>
