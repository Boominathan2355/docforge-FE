<template>
  <li class="page-tree-node">
    <div 
      class="node-content" 
      :class="{ 'is-active': isActive }"
    >
      <button 
        class="toggle-btn" 
        @click.stop="handleToggle" 
        aria-label="Toggle node"
      >
        <span v-if="isLoading" class="spinner">↻</span>
        <span v-else-if="isExpanded">▾</span>
        <span v-else>▸</span>
      </button>

      <router-link :to="`/space/${spaceId}/page/${node._id}`" class="node-link">
        {{ node.title }}
      </router-link>
    </div>

    <!-- Recursive Children -->
    <ul v-if="isExpanded && hasChildren" class="node-children">
      <PageTreeNode
        v-for="child in children"
        :key="child._id"
        :node="child"
        :space-id="spaceId"
      />
    </ul>
    
    <!-- Edge case where they clicked expand, load finished, but there's no children -->
    <div v-else-if="isExpanded && !isLoading && !hasChildren" class="no-children-hint">
        No children pages
    </div>
  </li>
</template>

<script setup lang="ts">
import { inject, computed, type Ref } from 'vue';
import { useRoute } from 'vue-router';
import type { PageTreeNode as TreeNode } from '../../types/models';

defineOptions({ name: 'PageTreeNode' });

const props = defineProps<{
  node: TreeNode;
  spaceId: string;
}>();

const route = useRoute();

// Inject reactive state shared from the root PageTree container
interface PageTreeState {
  expandedNodes: Ref<Set<string>>;
  loadingNodes: Ref<Set<string>>;
  childrenCache: Ref<Map<string, TreeNode[]>>;
  toggleNode: (nodeId: string) => void;
}
const treeState = inject<PageTreeState>('pageTreeState')!;

// Reactive Computed properties checking against sets & maps
const isActive = computed(() => route.params.pageId === props.node._id);
const isExpanded = computed(() => treeState.expandedNodes.value.has(props.node._id));
const isLoading = computed(() => treeState.loadingNodes.value.has(props.node._id));
const children = computed(() => treeState.childrenCache.value.get(props.node._id) || []);
const hasChildren = computed(() => children.value.length > 0);

const handleToggle = () => {
  treeState.toggleNode(props.node._id);
};
</script>

<style scoped>
.page-tree-node {
  list-style: none;
  margin: 0;
  padding: 0;
}

.node-content {
  display: flex;
  align-items: center;
  padding: 6px 8px;
  margin-bottom: 2px;
  border-radius: 4px;
  transition: background-color 0.15s ease;
  user-select: none;
}

.node-content:hover {
  background-color: rgba(9, 30, 66, 0.04);
}

.node-content.is-active {
  background-color: rgba(0, 82, 204, 0.08); /* Highlight selected page */
}
.node-content.is-active .node-link {
  color: #0052cc;
  font-weight: 600;
}

.toggle-btn {
  background: transparent;
  border: none;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #6b778c;
  flex-shrink: 0;
  border-radius: 3px;
  font-size: 14px;
}
.toggle-btn:hover {
  background-color: rgba(9, 30, 66, 0.08);
}

.node-link {
  text-decoration: none;
  color: #172b4d;
  font-size: 0.875rem;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-grow: 1;
  padding-left: 4px;
}

.node-children {
  list-style: none;
  margin: 0;
  padding: 0 0 0 20px; /* Indent nested children strictly */
  position: relative;
}

.no-children-hint {
  padding-left: 32px;
  font-size: 0.75rem;
  color: #8993a4;
  margin-bottom: 8px;
  font-style: italic;
}

.spinner {
  display: inline-block;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  100% { transform: rotate(360deg); }
}
</style>
