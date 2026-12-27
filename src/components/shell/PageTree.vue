<script setup lang="ts">
import { reactive } from 'vue';
import type { PageTreeNode } from '@/types';

const props = withDefaults(
  defineProps<{
    nodes: PageTreeNode[];
    activePageId?: string;
    canEdit?: boolean;
    depth?: number;
  }>(),
  {
    activePageId: '',
    canEdit: true,
    depth: 0,
  },
);

const emit = defineEmits<{
  (e: 'select', pageId: string): void;
  (e: 'create', parentId?: string): void;
  (e: 'delete', pageId: string): void;
}>();

const collapsed = reactive<Record<string, boolean>>({});

function toggleCollapse(nodeId: string): void {
  collapsed[nodeId] = !collapsed[nodeId];
}
</script>

<template>
  <div class="page-tree">
    <div v-if="depth === 0" class="page-tree__header">
      <span class="page-tree__heading">Pages</span>
      <button
        v-if="canEdit"
        type="button"
        class="symbol-btn"
        title="Create new root page"
        @click="emit('create')"
      >
        + New
      </button>
    </div>

    <ul class="page-tree__list">
      <li v-for="node in nodes" :key="node.id" class="page-tree__item">
        <div
          class="page-tree__row"
          :class="{ 'page-tree__row--active': node.id === activePageId }"
          :style="{ paddingLeft: `${8 + depth * 14}px` }"
        >
          <button
            v-if="node.children && node.children.length > 0"
            type="button"
            class="page-tree__toggle"
            :aria-label="collapsed[node.id] ? 'Expand section' : 'Collapse section'"
            @click.stop="toggleCollapse(node.id)"
          >
            {{ collapsed[node.id] ? '▸' : '▾' }}
          </button>
          <span v-else class="page-tree__dot" aria-hidden="true">•</span>

          <button type="button" class="page-tree__label" @click="emit('select', node.id)">
            {{ node.title }}
          </button>

          <button
            v-if="canEdit"
            type="button"
            class="page-tree__subadd"
            title="Add sub-page"
            aria-label="Add sub-page"
            @click.stop="emit('create', node.id)"
          >
            +
          </button>

          <button
            v-if="canEdit"
            type="button"
            class="page-tree__delete"
            title="Delete page"
            aria-label="Delete page"
            @click.stop="emit('delete', node.id)"
          >
            ×
          </button>
        </div>

        <PageTree
          v-if="node.children && node.children.length > 0 && !collapsed[node.id]"
          :nodes="node.children"
          :active-page-id="activePageId"
          :can-edit="canEdit"
          :depth="depth + 1"
          @select="emit('select', $event)"
          @create="emit('create', $event)"
          @delete="emit('delete', $event)"
        />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.page-tree {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 8px;
}

.page-tree__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px;
}

.page-tree__heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--muted-text);
}

.page-tree__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.page-tree__row {
  display: flex;
  align-items: center;
  gap: 4px;
  border-radius: var(--radius-sm);
  padding-right: 4px;
}

.page-tree__row:hover {
  background: var(--surface-subtle);
}

.page-tree__row--active {
  background: var(--accent-soft);
  color: var(--accent-color-strong);
}

.page-tree__toggle,
.page-tree__dot {
  width: 16px;
  height: 20px;
  border: none;
  background: transparent;
  color: var(--muted-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  cursor: pointer;
  flex-shrink: 0;
}

.page-tree__label {
  flex: 1;
  min-width: 0;
  text-align: left;
  border: none;
  background: transparent;
  padding: 5px 2px;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.page-tree__row--active .page-tree__label {
  font-weight: 600;
}

.page-tree__subadd,
.page-tree__delete {
  opacity: 0;
  border: none;
  background: transparent;
  color: var(--muted-text);
  cursor: pointer;
  font-size: 13px;
  padding: 2px 4px;
}

.page-tree__row:hover .page-tree__subadd,
.page-tree__row:hover .page-tree__delete,
.page-tree__subadd:focus-visible,
.page-tree__delete:focus-visible {
  opacity: 1;
}
</style>
