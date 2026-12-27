<script setup lang="ts">
import { computed, ref } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import DataTable from '@/components/common/DataTable.vue';
import type { AuditLog, TableColumn } from '@/types';

type AuditRow = AuditLog & Record<string, unknown>;

const filterQuery = ref<string>('');

const logs = ref<AuditRow[]>([
  {
    id: 'aud-1',
    actorId: 'usr-1',
    action: 'PERMISSION_GRANT_CREATED',
    resourceType: 'space',
    resourceId: 'spc-arch',
    before: null,
    after: { role: 'EDITOR', effect: 'allow' },
    ip: '10.24.1.18',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'aud-2',
    actorId: 'usr-2',
    action: 'PAGE_PUBLISHED',
    resourceType: 'page',
    resourceId: 'pg-rbac',
    before: { version: 3 },
    after: { version: 4 },
    ip: '10.24.1.42',
    timestamp: new Date().toISOString(),
  },
]);

const columns: TableColumn<AuditRow>[] = [
  { key: 'timestamp', label: 'Timestamp', sortable: true },
  { key: 'action', label: 'Action', sortable: true },
  { key: 'actorId', label: 'Actor', sortable: true },
  { key: 'resourceType', label: 'Resource' },
  { key: 'resourceId', label: 'Target ID' },
];

const filteredLogs = computed<AuditRow[]>(() => {
  const q = filterQuery.value.trim().toLowerCase();
  if (!q) return logs.value;
  return logs.value.filter(
    (item) =>
      item.action.toLowerCase().includes(q) ||
      item.actorId.toLowerCase().includes(q) ||
      item.resourceId.toLowerCase().includes(q),
  );
});
</script>

<template>
  <AppLayout
    :breadcrumbs="[
      { label: 'DocForge', to: '/dashboard' },
      { label: 'Admin', to: '/admin' },
      { label: 'Audit Log' },
    ]"
  >
    <div class="audit-view">
      <header class="audit-view__head">
        <h1 class="audit-view__title">Governance Audit Log</h1>
        <input
          v-model="filterQuery"
          type="search"
          class="field-input audit-view__search"
          placeholder="Filter by action, actor, or target ID..."
        />
      </header>

      <DataTable :columns="columns" :rows="filteredLogs">
        <template #cell-timestamp="{ row }">
          <span>{{ new Date(row.timestamp).toLocaleString() }}</span>
        </template>
        <template #cell-action="{ row }">
          <span class="chip chip--accent">{{ row.action }}</span>
        </template>
        <template #cell-resourceId="{ row }">
          <code>{{ row.resourceId }}</code>
        </template>
      </DataTable>
    </div>
  </AppLayout>
</template>

<style scoped>
.audit-view {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 1080px;
}

.audit-view__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.audit-view__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 21px;
}

.audit-view__search {
  max-width: 300px;
}
</style>
