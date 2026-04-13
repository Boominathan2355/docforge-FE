<template>
  <div class="page-tree-container">
    <div class="tree-header">
      <h3>Pages</h3>
    </div>

    <div v-if="loadingRoot" class="loading-state">
      <span class="spinner">↻</span> Loading pages...
    </div>
    
    <div v-else-if="error" class="error-msg">
      {{ error }}
    </div>
    
    <ul v-else-if="rootNodes.length > 0" class="page-tree-root">
      <PageTreeNode
        v-for="node in rootNodes"
        :key="node._id"
        :node="node"
        :space-id="spaceId"
      />
    </ul>
    
    <div v-else class="empty-state">
      This space has no pages yet.
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, provide } from 'vue';
import { pageApi } from '../../services/page.api';
import type { PageTreeNode as TreeNode } from '../../types/models';
import PageTreeNode from './PageTreeNode.vue';

const props = defineProps<{ spaceId: string }>();

const rootNodes = ref<TreeNode[]>([]);
const loadingRoot = ref(false);
const error = ref<string | null>(null);

// State accessible to all recursive tree nodes
const expandedNodes = ref<Set<string>>(new Set());
const loadingNodes = ref<Set<string>>(new Set());
const childrenCache = ref<Map<string, TreeNode[]>>(new Map());

const fetchRoots = async () => {
  if (!props.spaceId) return;
  
  loadingRoot.value = true;
  error.value = null;
  expandedNodes.value.clear();
  loadingNodes.value.clear();
  childrenCache.value.clear();
  
  try {
    const { nodes } = await pageApi.listTree(props.spaceId, 1, 100);
    rootNodes.value = nodes;
  } catch (err) {
    error.value = 'Failed to load page tree.';
  } finally {
    loadingRoot.value = false;
  }
};

// Refetch the root specifically when the space changes
watch(() => props.spaceId, fetchRoots, { immediate: true });

// Handle recursive expanding & fetching children lazily
const toggleNode = async (nodeId: string) => {
  if (expandedNodes.value.has(nodeId)) {
    // Collapse
    expandedNodes.value.delete(nodeId);
  } else {
    // Expand
    expandedNodes.value.add(nodeId);
    
    // Lazy fetch children if not already cached
    if (!childrenCache.value.has(nodeId) && !loadingNodes.value.has(nodeId)) {
      loadingNodes.value.add(nodeId);
      try {
        const { nodes } = await pageApi.getChildren(nodeId, 1, 100);
        childrenCache.value.set(nodeId, nodes);
      } catch (err) {
        console.error('Failed to fetch children for node:', nodeId);
      } finally {
        loadingNodes.value.delete(nodeId);
      }
    }
  }
};

// Provide state management directly to recursive children without prop drilling
provide('pageTreeState', {
  expandedNodes,
  loadingNodes,
  childrenCache,
  toggleNode
});
</script>

<style scoped>
.page-tree-container {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #172b4d;
}

.tree-header h3 {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #5e6c84;
  margin-top: 0;
  margin-bottom: 12px;
  font-weight: 700;
}

.page-tree-root {
  list-style: none;
  padding: 0;
  margin: 0;
}

.loading-state,
.empty-state {
  font-size: 0.85rem;
  color: #6b778c;
  padding: 8px 0;
}
.error-msg {
  font-size: 0.85rem;
  color: #de350b;
}

.spinner {
  display: inline-block;
  animation: spin 1s linear infinite;
  margin-right: 4px;
}
@keyframes spin {
  100% { transform: rotate(360deg); }
}
</style>
