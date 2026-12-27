<script setup lang="ts">
import { computed, watchEffect } from 'vue';
import type { HierarchyNode, PermissionGrant, ResourceType } from '@/types';
import { usePermissionsStore, type NewPermissionGrant } from '@/stores/permissions.store';
import PermissionGrantForm from './PermissionGrantForm.vue';
import PermissionGrantList from './PermissionGrantList.vue';
import RoleBadge from '@/components/shell/RoleBadge.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    resourceId: string;
    resourceType?: ResourceType;
    chain?: HierarchyNode[];
  }>(),
  {
    resourceType: 'page',
    chain: undefined,
  },
);

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const permissions = usePermissionsStore();

watchEffect(() => {
  if (props.open && props.resourceId) {
    permissions.loadGrants(props.resourceId);
    permissions.resolveEffective(props.resourceId, props.chain);
  }
});

const grants = computed<PermissionGrant[]>(
  () => permissions.grantsByResource[props.resourceId] || [],
);

const effective = computed(() => permissions.effectiveByPage[props.resourceId]);

function handleAddGrant(grant: NewPermissionGrant): void {
  permissions.addGrant(props.resourceId, grant);
  permissions.resolveEffective(props.resourceId, props.chain);
}

function handleRemoveGrant(grantId: string): void {
  permissions.removeGrant(props.resourceId, grantId);
  permissions.resolveEffective(props.resourceId, props.chain);
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="perm-backdrop" @click.self="emit('close')">
      <aside class="perm-drawer card" role="dialog" aria-modal="true" aria-label="Resource permissions">
        <div class="perm-drawer__header">
          <div>
            <h2 class="perm-drawer__title">Permissions</h2>
            <p class="perm-drawer__subtitle">
              {{ resourceType }} • {{ resourceId }}
            </p>
          </div>
          <button type="button" class="symbol-btn" aria-label="Close drawer" @click="emit('close')">
            ×
          </button>
        </div>

        <div v-if="effective" class="perm-drawer__effective card">
          <span class="perm-drawer__effective-label">Effective Access</span>
          <div class="perm-drawer__effective-val">
            <RoleBadge :role="effective.role" />
            <span class="chip" :class="{ 'chip--accent': effective.allowed }">
              {{ effective.allowed ? 'Allowed' : 'Denied' }}
            </span>
          </div>
        </div>

        <PermissionGrantForm :resource-type="resourceType" @submit="handleAddGrant" />

        <div class="perm-drawer__list">
          <h3 class="perm-drawer__section-title">Active Grants</h3>
          <PermissionGrantList
            :grants="grants"
            @remove="handleRemoveGrant"
          />
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.perm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: color-mix(in srgb, var(--ink-color) 35%, transparent);
  display: flex;
  justify-content: flex-end;
}

.perm-drawer {
  width: 100%;
  max-width: 420px;
  height: 100%;
  border-radius: 0;
  border-right: none;
  padding: 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.perm-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.perm-drawer__title {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}

.perm-drawer__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--muted-text);
  font-family: var(--font-mono);
}

.perm-drawer__effective {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--surface-subtle);
}

.perm-drawer__effective-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted-text);
}

.perm-drawer__effective-val {
  display: flex;
  align-items: center;
  gap: 6px;
}

.perm-drawer__section-title {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
}

.perm-drawer__list {
  display: flex;
  flex-direction: column;
}
</style>
