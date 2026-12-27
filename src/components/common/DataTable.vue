<script setup lang="ts" generic="T extends Record<string, unknown>">
import { computed, ref } from 'vue';
import type { TableColumn } from '@/types';

const props = withDefaults(
  defineProps<{
    columns: TableColumn<T>[];
    rows: T[];
    rowKey?: string;
    emptyText?: string;
  }>(),
  {
    rowKey: 'id',
    emptyText: 'No records available.',
  },
);

const emit = defineEmits<{
  (e: 'row-click', row: T): void;
}>();

const sortKey = ref<string>('');
const sortDir = ref<'asc' | 'desc'>('asc');

function toggleSort(col: TableColumn<T>): void {
  if (!col.sortable) return;
  if (sortKey.value === col.key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey.value = col.key;
    sortDir.value = 'asc';
  }
}

const sortedRows = computed<T[]>(() => {
  if (!sortKey.value) return props.rows;
  const key = sortKey.value;
  const dir = sortDir.value === 'asc' ? 1 : -1;
  return [...props.rows].sort((a, b) => {
    const av = String(a[key] ?? '');
    const bv = String(b[key] ?? '');
    return av.localeCompare(bv) * dir;
  });
});

function getRowId(row: T, index: number): string {
  const val = row[props.rowKey];
  return val !== undefined && val !== null ? String(val) : String(index);
}
</script>

<template>
  <div class="data-table card">
    <table class="data-table__el">
      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            :style="{ width: col.width, textAlign: col.align || 'left' }"
          >
            <button
              v-if="col.sortable"
              type="button"
              class="data-table__sort"
              @click="toggleSort(col)"
            >
              <span>{{ col.label }}</span>
              <span class="data-table__sort-ind" aria-hidden="true">
                {{ sortKey === col.key ? (sortDir === 'asc' ? '↑' : '↓') : '↕' }}
              </span>
            </button>
            <span v-else>{{ col.label }}</span>
          </th>
        </tr>
      </thead>
      <tbody v-if="sortedRows.length > 0">
        <tr
          v-for="(row, index) in sortedRows"
          :key="getRowId(row, index)"
          class="data-table__row"
          @click="emit('row-click', row)"
        >
          <td
            v-for="col in columns"
            :key="col.key"
            :style="{ textAlign: col.align || 'left' }"
          >
            <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
              {{ row[col.key] ?? '—' }}
            </slot>
          </td>
        </tr>
      </tbody>
      <tbody v-else>
        <tr>
          <td :colspan="columns.length" class="data-table__empty">
            {{ emptyText }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.data-table {
  overflow-x: auto;
}

.data-table__el {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.data-table__el th {
  background: var(--surface-subtle);
  border-bottom: 1px solid var(--border-color);
  padding: 9px 12px;
  font-weight: 700;
  color: var(--muted-text);
  font-size: 12px;
  white-space: nowrap;
}

.data-table__el td {
  border-bottom: 1px solid var(--border-color);
  padding: 10px 12px;
  color: var(--ink-color);
  vertical-align: middle;
}

.data-table__row:last-child td {
  border-bottom: none;
}

.data-table__row:hover {
  background: var(--surface-subtle);
}

.data-table__sort {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.data-table__sort-ind {
  font-size: 11px;
  color: var(--muted-text);
}

.data-table__empty {
  text-align: center;
  color: var(--muted-text);
  padding: 24px 12px;
}
</style>
