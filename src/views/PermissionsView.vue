<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import PermissionGrantForm, { type GrantUserOption } from '@/components/permissions/PermissionGrantForm.vue';
import PermissionGrantList from '@/components/permissions/PermissionGrantList.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import { usePermissionsStore, type NewPermissionGrant } from '@/stores/permissions.store';
import { useWorkspaceStore } from '@/stores/workspace.store';
import { apiFetch } from '@/utils/api-client';
import type { GlobalRole, PermissionGrant, ResourceType } from '@/types';

interface ResourceOption {
  id: string;
  label: string;
}

const auth = useAuthStore();
const workspace = useWorkspaceStore();
const permissions = usePermissionsStore();
const toast = useToast();

const resourceType = ref<ResourceType>('project');
const selectedResourceId = ref<string>('');
const userOptions = ref<Array<GrantUserOption & { role?: GlobalRole }>>([]);
const loadingResources = ref<boolean>(false);

const resourceOptions = computed<ResourceOption[]>(() => {
  if (resourceType.value === 'project') {
    return workspace.projects.map((p) => ({ id: p.id, label: p.name }));
  }
  if (resourceType.value === 'product') {
    return workspace.products.map((p) => ({ id: p.id, label: p.name }));
  }
  if (resourceType.value === 'space') {
    return workspace.spaces.map((s) => ({ id: s.id, label: `${s.name} (${s.key})` }));
  }
  return workspace.getFlatPages().map((pg) => ({ id: pg.id, label: pg.title }));
});

const subjectLabels = computed<Record<string, string>>(() => {
  const map: Record<string, string> = {};
  for (const u of userOptions.value) {
    map[u.id] = u.username ? `${u.name} (${u.username})` : u.name;
  }
  return map;
});

const activeGrants = computed<PermissionGrant[]>(() =>
  selectedResourceId.value ? permissions.grantsByResource[selectedResourceId.value] || [] : [],
);

async function loadAllResources(): Promise<void> {
  loadingResources.value = true;
  try {
    await Promise.all([
      workspace.loadProjects(),
      workspace.loadProducts(),
      workspace.loadSpaces(),
    ]);
    if (workspace.spaces.length > 0) {
      await workspace.loadPageTree(workspace.spaces[0].id);
    }
  } finally {
    loadingResources.value = false;
  }

  if (auth.role === 'SUPER_ADMIN') {
    try {
      const data = await apiFetch<{
        users?: Array<GrantUserOption & { _id?: string; role?: GlobalRole }>;
      }>('/api/admin/users', { silentAuthRedirect: true });
      if (Array.isArray(data.users)) {
        // Super Admins have default full access and do not need explicit grants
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

watch(
  resourceOptions,
  (opts) => {
    if (!opts.some((o) => o.id === selectedResourceId.value)) {
      selectedResourceId.value = opts[0]?.id || '';
    }
  },
  { immediate: true },
);

watch(
  () => [resourceType.value, selectedResourceId.value] as const,
  async ([rType, rId]) => {
    if (!rId) return;
    try {
      await permissions.loadGrants(rId, rType);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'Failed to load permissions', 'error');
    }
  },
  { immediate: true },
);

async function handleAddGrant(grant: NewPermissionGrant): Promise<void> {
  if (!selectedResourceId.value) return;
  try {
    await permissions.addGrant(selectedResourceId.value, grant);
    toast.push('Permission grant saved', 'success');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to save permission grant', 'error');
  }
}

async function handleUpdateGrant(grant: PermissionGrant): Promise<void> {
  if (!selectedResourceId.value) return;
  try {
    await permissions.addGrant(selectedResourceId.value, {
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
  if (!selectedResourceId.value) return;
  try {
    await permissions.removeGrant(selectedResourceId.value, grantId);
    toast.push('Permission grant revoked', 'info');
  } catch (err) {
    toast.push(err instanceof Error ? err.message : 'Failed to revoke permission', 'error');
  }
}

onMounted(() => {
  void loadAllResources();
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
          <h1 class="permissions-view__title">Access &amp; Role Permissions</h1>
          <p class="permissions-view__desc">
            Assign or update Viewer, Editor, and Admin access for Admin and Member accounts across Projects, Products, Spaces, and Pages.
          </p>
        </div>
        <span class="chip chip--accent">Super Admin: Full Access by Default</span>
      </header>

      <section class="permissions-view__selector card">
        <label class="permissions-view__field">
          <span>Resource Level</span>
          <select v-model="resourceType" class="field-select">
            <option value="project">Project</option>
            <option value="product">Product</option>
            <option value="space">Space</option>
            <option value="page">Page</option>
          </select>
        </label>

        <label class="permissions-view__field permissions-view__field--grow">
          <span>Target Resource</span>
          <select v-model="selectedResourceId" class="field-select" :disabled="resourceOptions.length === 0">
            <option v-if="resourceOptions.length === 0" value="">No resources available</option>
            <option v-for="opt in resourceOptions" :key="opt.id" :value="opt.id">
              {{ opt.label }}
            </option>
          </select>
        </label>
      </section>

      <EmptyState
        v-if="!selectedResourceId"
        title="Select a resource"
        description="Create a project, product, space, or page to manage role access."
      />

      <div v-else class="permissions-view__grid">
        <div class="permissions-view__col">
          <h2 class="permissions-view__subhead">Grant or Update Role Access</h2>
          <PermissionGrantForm
            :resource-type="resourceType"
            :users="userOptions"
            @submit="handleAddGrant"
          />
        </div>

        <div class="permissions-view__col">
          <h2 class="permissions-view__subhead">
            Active Grants ({{ activeGrants.length }})
          </h2>
          <PermissionGrantList
            :grants="activeGrants"
            :can-manage="true"
            :subject-labels="subjectLabels"
            @update="handleUpdateGrant"
            @remove="handleRemoveGrant"
          />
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

.permissions-view__selector {
  padding: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.permissions-view__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-text);
  min-width: 180px;
}

.permissions-view__field--grow {
  flex: 1;
}

.permissions-view__grid {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(320px, 1.3fr);
  gap: 16px;
  align-items: start;
}

.permissions-view__col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.permissions-view__subhead {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

@media (max-width: 900px) {
  .permissions-view__grid {
    grid-template-columns: 1fr;
  }
}
</style>
