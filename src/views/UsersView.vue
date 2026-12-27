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

const editingUserId = ref<string | null>(null);
const newUsername = ref<string>('');
const newName = ref<string>('');
const newPassword = ref<string>('');
const showFormPassword = ref<boolean>(false);
const newRole = ref<GlobalRole>('MEMBER');
const showForm = ref<boolean>(false);

const columns: TableColumn<UserRow>[] = [
  { key: 'username', label: 'Username', sortable: true },
  { key: 'name', label: 'Name', sortable: true },
  { key: 'role', label: 'Global Role', sortable: true },
  { key: 'isActive', label: 'Status' },
  { key: 'actions', label: 'Actions' },
];

function normalizeGlobalRole(rawRole: unknown): GlobalRole {
  const upper = String(rawRole || 'MEMBER').toUpperCase();
  if (upper === 'SUPER_ADMIN') return 'SUPER_ADMIN';
  if (upper === 'ADMIN') return 'ADMIN';
  return 'MEMBER';
}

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
      users.value = data.users.map((u) => ({
        ...u,
        id: u.id || String(u._id || ''),
        role: normalizeGlobalRole(u.role),
      }));
    }
  } catch {
    toast.push('Unable to reach backend', 'error');
  }
}

function openCreateForm(): void {
  editingUserId.value = null;
  newUsername.value = '';
  newName.value = '';
  newPassword.value = '';
  newRole.value = 'MEMBER';
  showFormPassword.value = false;
  showForm.value = !showForm.value;
}

function openEditForm(user: UserRow): void {
  editingUserId.value = user.id;
  newUsername.value = user.username || '';
  newName.value = user.name || '';
  newPassword.value = '';
  newRole.value = normalizeGlobalRole(user.role);
  showFormPassword.value = false;
  showForm.value = true;
}

function closeForm(): void {
  showForm.value = false;
  editingUserId.value = null;
  newUsername.value = '';
  newName.value = '';
  newPassword.value = '';
  newRole.value = 'MEMBER';
}

async function submitUserForm(): Promise<void> {
  try {
    const isEdit = Boolean(editingUserId.value);
    const url = isEdit ? `/api/admin/users/${editingUserId.value}` : '/api/admin/users';
    const method = isEdit ? 'PATCH' : 'POST';

    const payload: Record<string, unknown> = {
      username: newUsername.value.trim(),
      name: newName.value.trim() || newUsername.value.trim(),
      role: newRole.value,
    };
    if (!isEdit || newPassword.value.trim().length > 0) {
      payload.password = newPassword.value;
    }

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as { user?: UserRow; message?: string };
    if (!response.ok || !data.user) {
      toast.push(data.message || `Failed to ${isEdit ? 'update' : 'create'} user`, 'error');
      return;
    }

    closeForm();
    await loadUsers();
    toast.push(isEdit ? 'User updated' : 'User created', 'success');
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
      await loadUsers();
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
      await loadUsers();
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
      await loadUsers();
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
        <button type="button" class="btn btn--primary btn--sm" @click="openCreateForm">
          {{ showForm && !editingUserId ? 'Close' : '+ Add User' }}
        </button>
      </header>

      <form v-if="showForm" class="users-view__form card" @submit.prevent="submitUserForm">
        <input
          v-model="newUsername"
          type="text"
          class="field-input"
          placeholder="Username"
          minlength="2"
          required
        />
        <input
          v-model="newName"
          type="text"
          class="field-input"
          placeholder="Full Name (optional)"
        />
        <div class="users-view__pw-wrap">
          <input
            v-model="newPassword"
            :type="showFormPassword ? 'text' : 'password'"
            class="field-input"
            :placeholder="editingUserId ? 'New password (optional)' : 'Password (min 8 chars)'"
            :minlength="editingUserId ? undefined : 8"
            :required="!editingUserId"
          />
          <button
            type="button"
            class="btn btn--sm"
            :aria-pressed="showFormPassword"
            @click="showFormPassword = !showFormPassword"
          >
            {{ showFormPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <select v-model="newRole" class="field-select" aria-label="User role">
          <option value="MEMBER">MEMBER</option>
          <option value="ADMIN">ADMIN</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
        <div class="users-view__form-actions">
          <button type="button" class="btn btn--sm" @click="closeForm">Cancel</button>
          <button type="submit" class="btn btn--primary btn--sm">
            {{ editingUserId ? 'Update User' : 'Create User' }}
          </button>
        </div>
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
              @click="openEditForm(row)"
            >
              Edit
            </button>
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
  max-width: 1120px;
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
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
  padding: 14px;
  align-items: center;
}

.users-view__pw-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.users-view__form-actions {
  display: inline-flex;
  gap: 8px;
  justify-content: flex-end;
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
