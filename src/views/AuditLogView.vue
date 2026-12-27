<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppLayout from '@/layouts/AppLayout.vue';
import DataTable from '@/components/common/DataTable.vue';
import { useAuthStore } from '@/stores/auth.store';
import type { AuditLog, TableColumn } from '@/types';

type AuditRow = AuditLog & Record<string, unknown>;

const auth = useAuthStore();
const filterQuery = ref<string>('');
const logs = ref<AuditRow[]>([]);

const columns: TableColumn<AuditRow>[] = [
  { key: 'timestamp', label: 'Timestamp', sortable: true },
  { key: 'action', label: 'Action', sortable: true },
  { key: 'actorId', label: 'Actor', sortable: true },
  { key: 'resourceType', label: 'Resource' },
  { key: 'resourceId', label: 'Target ID' },
];

async function loadAuditLogs(): Promise<void> {
  try {
    const response = await fetch('/api/admin/audit-logs', {
      headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
    });
    if (!response.ok) return;
    const data = (await response.json()) as { logs?: Array<AuditRow & { _id?: string }> };
    if (Array.isArray(data.logs)) {
      logs.value = data.logs.map((item) => ({ ...item, id: item.id || String(item._id || '') }));
    }
  } catch {
    // Keep empty list when API is unavailable
  }
}

onMounted(() => {
  void loadAuditLogs();
});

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
