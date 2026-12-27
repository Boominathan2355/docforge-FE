<script setup lang="ts">
import type { PermissionGrant } from '@/types';
import RoleBadge from '@/components/shell/RoleBadge.vue';

withDefaults(
  defineProps<{
    grants: PermissionGrant[];
    canManage?: boolean;
  }>(),
  {
    canManage: true,
  },
);

const emit = defineEmits<{
  (e: 'remove', grantId: string): void;
}>();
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
          <strong>{{ grant.subjectId }}</strong>
        </div>
        <div class="grant-list__meta">
          <span class="chip">{{ grant.resourceType }}</span>
          <RoleBadge :role="grant.role" />
          <span class="chip" :class="{ 'chip--accent': grant.effect === 'allow' }">
            {{ grant.effect.toUpperCase() }}
          </span>
        </div>
      </div>

      <button
        v-if="canManage"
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
}

.grant-list__subject {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.grant-list__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
