<script setup lang="ts">
import { ref } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import DataTable from '@/components/common/DataTable.vue';
import ToastHost from '@/components/common/ToastHost.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import { useToast } from '@/composables/useToast';
import type { GlobalRole, TableColumn, User } from '@/types';

type UserRow = User & Record<string, unknown>;

const toast = useToast();

const users = ref<UserRow[]>([
  {
    id: 'usr-1',
    name: 'Alex Rivera',
    email: 'alex.rivera@docforge.dev',
    role: 'SUPER_ADMIN',
    isActive: true,
  },
  {
    id: 'usr-2',
    name: 'Maya Lin',
    email: 'maya.lin@docforge.dev',
    role: 'ADMIN',
    isActive: true,
  },
  {
    id: 'usr-3',
    name: 'Samira Patel',
    email: 'samira.patel@docforge.dev',
    role: 'MEMBER',
    isActive: true,
  },
]);

const columns: TableColumn<UserRow>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'email', label: 'Email', sortable: true },
  { key: 'role', label: 'Global Role', sortable: true },
  { key: 'isActive', label: 'Status' },
];

function updateRole(userId: string, nextRole: GlobalRole): void {
  users.value = users.value.map((u) => (u.id === userId ? { ...u, role: nextRole } : u));
  toast.push(`Updated role to ${nextRole}`, 'success');
}
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: 'Admin', to: '/admin' },
      { label: 'Users & Roles' },
    ]"
  >
    <div class="users-view">
      <header class="users-view__head">
        <h1 class="users-view__title">Users &amp; Global Roles</h1>
      </header>

      <DataTable :columns="columns" :rows="users">
        <template #cell-role="{ row }">
          <div class="users-view__role-cell">
            <RoleBadge :role="row.role" />
            <select
              class="field-select users-view__select"
              :value="row.role"
              aria-label="Change user role"
              @change="updateRole(row.id, ($event.target as HTMLSelectElement).value as GlobalRole)"
            >
              <option value="MEMBER">MEMBER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
        </template>

        <template #cell-isActive="{ row }">
          <span class="chip" :class="{ 'chip--accent': row.isActive }">
            {{ row.isActive ? 'Active' : 'Suspended' }}
          </span>
        </template>
      </DataTable>
    </div>

    <ToastHost />
  </AppLayout>
</template>

<style scoped>
.users-view {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 1020px;
}

.users-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.users-view__role-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.users-view__select {
  width: auto;
  padding: 4px 8px;
  font-size: 12px;
}
</style>
