<script setup lang="ts">
import { ref } from 'vue';
import type { GrantEffect, PermissionGrant, ResourceRole } from '@/types';
import RoleBadge from '@/components/shell/RoleBadge.vue';

withDefaults(
  defineProps<{
    grants: PermissionGrant[];
    canManage?: boolean;
    subjectLabels?: Record<string, string>;
  }>(),
  {
    canManage: true,
    subjectLabels: () => ({}),
  },
);

const emit = defineEmits<{
  (e: 'remove', grantId: string): void;
  (e: 'update', grant: PermissionGrant): void;
}>();

const editingGrantId = ref<string | null>(null);
const editRole = ref<ResourceRole>('EDITOR');
const editEffect = ref<GrantEffect>('allow');

function startEdit(grant: PermissionGrant): void {
  editingGrantId.value = grant.id;
  editRole.value = String(grant.role || 'EDITOR').toUpperCase() as ResourceRole;
  editEffect.value = grant.effect || 'allow';
}

function cancelEdit(): void {
  editingGrantId.value = null;
}

function saveEdit(grant: PermissionGrant): void {
  emit('update', {
    ...grant,
    role: editRole.value,
    effect: editEffect.value,
  });
  editingGrantId.value = null;
}
</script>

<template>
  <div class="grant-list">
    <div v-if="grants.length === 0" class="grant-list__empty">
      No explicit grants configured at this level.
    </div>

    <div v-for="grant in grants" :key="grant.id" class="grant-list__item card">
      <div class="grant-list__info">
        <div class="grant-list__subject">
          <span class="chip">{{ grant.subjectType }}</span>
          <strong>{{ subjectLabels[grant.subjectId] || grant.subjectId }}</strong>
        </div>

        <div v-if="editingGrantId === grant.id" class="grant-list__edit-row">
          <select v-model="editRole" class="field-select grant-list__select" aria-label="Edit role">
            <option value="VIEWER">VIEWER</option>
            <option value="EDITOR">EDITOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select v-model="editEffect" class="field-select grant-list__select" aria-label="Edit effect">
            <option value="allow">Allow</option>
            <option value="deny">Deny</option>
          </select>
          <button type="button" class="btn btn--primary btn--sm" @click="saveEdit(grant)">
            Save
          </button>
          <button type="button" class="btn btn--sm" @click="cancelEdit">
            Cancel
          </button>
        </div>

        <div v-else class="grant-list__meta">
          <span class="chip">{{ grant.resourceType }}</span>
          <RoleBadge :role="grant.role" />
          <span class="chip" :class="{ 'chip--accent': grant.effect === 'allow' }">
            {{ grant.effect.toUpperCase() }}
          </span>
        </div>
      </div>

      <div v-if="canManage && editingGrantId !== grant.id" class="grant-list__actions">
        <button
          type="button"
          class="btn btn--sm"
          aria-label="Edit grant"
          title="Edit grant"
          @click="startEdit(grant)"
        >
          Edit
        </button>
        <button
          type="button"
          class="symbol-btn"
          aria-label="Revoke grant"
          title="Revoke grant"
          @click="emit('remove', grant.id)"
        >
          ×
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.grant-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.grant-list__empty {
  padding: 16px;
  text-align: center;
  font-size: 13px;
  color: var(--muted-text);
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-md);
}

.grant-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
}

.grant-list__info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.grant-list__subject {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.grant-list__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.grant-list__edit-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.grant-list__select {
  width: auto;
  padding: 4px 8px;
  font-size: 12px;
}

.grant-list__actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
