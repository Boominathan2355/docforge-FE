<script setup lang="ts">
import { onMounted } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import { useAuthStore } from '@/stores/auth.store';
import { useWorkspaceStore } from '@/stores/workspace.store';

const auth = useAuthStore();
const workspace = useWorkspaceStore();

onMounted(() => {
  void workspace.loadProjects();
  void workspace.loadProducts();
  void workspace.loadSpaces();
});
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: 'Administration' },
    ]"
  >
    <div class="admin-overview">
      <header class="admin-overview__head card">
        <div>
          <h1 class="admin-overview__title">Platform Administration</h1>
          <p class="admin-overview__desc">
            Global governance, identity roles, and immutable audit telemetry.
          </p>
        </div>
        <RoleBadge :role="auth.role" />
      </header>

      <div class="admin-overview__stats">
        <div class="admin-overview__stat card">
          <span class="admin-overview__stat-label">Projects</span>
          <strong class="admin-overview__stat-val">{{ workspace.projects.length }}</strong>
        </div>
        <div class="admin-overview__stat card">
          <span class="admin-overview__stat-label">Products</span>
          <strong class="admin-overview__stat-val">{{ workspace.products.length }}</strong>
        </div>
        <div class="admin-overview__stat card">
          <span class="admin-overview__stat-label">Spaces</span>
          <strong class="admin-overview__stat-val">{{ workspace.spaces.length }}</strong>
        </div>
      </div>

      <div class="admin-overview__links">
        <RouterLink to="/admin/users" class="admin-overview__link card">
          <strong>Users &amp; Roles</strong>
          <span>Manage global roles and group memberships ›</span>
        </RouterLink>
        <RouterLink to="/admin/permissions" class="admin-overview__link card">
          <strong>Permissions</strong>
          <span>Update Viewer, Editor, and Admin access across all resources ›</span>
        </RouterLink>
        <RouterLink to="/admin/audit" class="admin-overview__link card">
          <strong>Audit Log</strong>
          <span>Inspect before/after snapshots of governance mutations ›</span>
        </RouterLink>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.admin-overview {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.admin-overview__head {
  padding: 18px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.admin-overview__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.admin-overview__desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--muted-text);
}

.admin-overview__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.admin-overview__stat {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.admin-overview__stat-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-text);
}

.admin-overview__stat-val {
  font-size: 24px;
  font-family: var(--font-display);
}

.admin-overview__links {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.admin-overview__link {
  padding: 16px;
  text-decoration: none;
  color: var(--ink-color);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-overview__link span {
  font-size: 13px;
  color: var(--accent-color-strong);
}
</style>
