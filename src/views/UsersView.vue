<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import DataTable from '@/components/common/DataTable.vue';
import ToastHost from '@/components/common/ToastHost.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth.store';
import type { GlobalRole, TableColumn, User } from '@/types';

type UserRow = User & Record<string, unknown>;

const auth = useAuthStore();
const toast = useToast();

const users = ref<UserRow[]>([]);
const pendingAction = ref<{ type: 'deactivate' | 'delete'; user: UserRow } | null>(null);

const newUsername = ref<string>('');
const newName = ref<string>('');
const newPassword = ref<string>('');
const newRole = ref<GlobalRole>('MEMBER');
const showCreateForm = ref<boolean>(false);

const columns: TableColumn<UserRow>[] = [
  { key: 'username', label: 'Username', sortable: true },
  { key: 'name', label: 'Name', sortable: true },
  { key: 'role', label: 'Global Role', sortable: true },
  { key: 'isActive', label: 'Status' },
  { key: 'actions', label: 'Actions' },
];

async function loadUsers(): Promise<void> {
  try {
    const response = await fetch('/api/admin/users', {
      headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
    });
    if (!response.ok) {
      toast.push('Failed to load users from backend', 'error');
      return;
    }
    const data = (await response.json()) as { users?: Array<UserRow & { _id?: string }> };
    if (Array.isArray(data.users)) {
      users.value = data.users.map((u) => ({ ...u, id: u.id || String(u._id || '') }));
    }
  } catch {
    toast.push('Unable to reach backend', 'error');
  }
}

async function createUser(): Promise<void> {
  try {
    const response = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      },
      body: JSON.stringify({
        username: newUsername.value.trim(),
        name: newName.value.trim() || newUsername.value.trim(),
        password: newPassword.value,
        role: newRole.value,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as { user?: UserRow; message?: string };
    if (!response.ok || !data.user) {
      toast.push(data.message || 'Failed to create user', 'error');
      return;
    }

    users.value = [data.user, ...users.value];
    newUsername.value = '';
    newName.value = '';
    newPassword.value = '';
    newRole.value = 'MEMBER';
    showCreateForm.value = false;
    toast.push('User created', 'success');
  } catch {
    toast.push('Unable to reach backend', 'error');
  }
}

async function updateRole(userId: string, nextRole: GlobalRole): Promise<void> {
  try {
    const response = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      },
      body: JSON.stringify({ role: nextRole }),
    });
    if (response.ok) {
      users.value = users.value.map((u) => (u.id === userId ? { ...u, role: nextRole } : u));
      toast.push(`Updated role to ${nextRole}`, 'success');
    } else {
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      toast.push(data.message || 'Failed to update role', 'error');
    }
  } catch {
    toast.push('Unable to reach backend', 'error');
  }
}

async function confirmUserAction(): Promise<void> {
  const current = pendingAction.value;
  if (!current) return;
  pendingAction.value = null;

  try {
    if (current.type === 'deactivate') {
      const response = await fetch(`/api/admin/users/${current.user.id}/deactivate`, {
        method: 'PATCH',
        headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        toast.push(data.message || 'Failed to deactivate user', 'error');
        return;
      }
      users.value = users.value.map((u) =>
        u.id === current.user.id ? { ...u, isActive: false } : u,
      );
      toast.push(`Deactivated ${current.user.name}`, 'info');
    } else {
      const response = await fetch(`/api/admin/users/${current.user.id}`, {
        method: 'DELETE',
        headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        toast.push(data.message || 'Failed to delete user', 'error');
        return;
      }
      users.value = users.value.filter((u) => u.id !== current.user.id);
      toast.push(`Deleted ${current.user.name}`, 'info');
    }
  } catch {
    toast.push('Unable to reach backend', 'error');
  }
}

onMounted(() => {
  void loadUsers();
});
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
        <button type="button" class="btn btn--primary btn--sm" @click="showCreateForm = !showCreateForm">
          {{ showCreateForm ? 'Close' : '+ Add User' }}
        </button>
      </header>

      <form v-if="showCreateForm" class="users-view__form card" @submit.prevent="createUser">
        <input v-model="newUsername" type="text" class="field-input" placeholder="Username" minlength="2" required />
        <input v-model="newName" type="text" class="field-input" placeholder="Full Name (optional)" />
        <input v-model="newPassword" type="password" class="field-input" placeholder="Password (min 8 chars)" minlength="8" required />
        <select v-model="newRole" class="field-select" aria-label="New user role">
          <option value="MEMBER">MEMBER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
        <button type="submit" class="btn btn--primary btn--sm">Create</button>
      </form>

      <DataTable :columns="columns" :rows="users" empty-title="No users found">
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

        <template #cell-actions="{ row }">
          <div class="users-view__actions">
            <button
              type="button"
              class="btn btn--sm"
              :disabled="!row.isActive || row.id === auth.user?.id"
              @click="pendingAction = { type: 'deactivate', user: row }"
            >
              Deactivate
            </button>
            <button
              type="button"
              class="btn btn--sm"
              :disabled="row.id === auth.user?.id"
              @click="pendingAction = { type: 'delete', user: row }"
            >
              Delete
            </button>
          </div>
        </template>
      </DataTable>
    </div>

    <ConfirmDialog
      :open="Boolean(pendingAction)"
      :title="pendingAction?.type === 'delete' ? 'Delete user' : 'Deactivate user'"
      :message="
        pendingAction?.type === 'delete'
          ? `Permanently delete ${pendingAction?.user.name}?`
          : `Deactivate ${pendingAction?.user.name}? They will no longer be able to sign in.`
      "
      :confirm-label="pendingAction?.type === 'delete' ? 'Delete' : 'Deactivate'"
      @confirm="confirmUserAction"
      @cancel="pendingAction = null"
    />

    <ToastHost />
  </AppLayout>
</template>

<style scoped>
.users-view {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 1080px;
}

.users-view__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.users-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.users-view__form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
  padding: 14px;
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

.users-view__actions {
  display: inline-flex;
  gap: 6px;
}
</style>
