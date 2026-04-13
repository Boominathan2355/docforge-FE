<template>
  <ul :class="level > 0 ? 'ml-3 border-l border-slate-200/50 pl-1' : 'space-y-[2px] mt-1'">
    <li v-for="node in nodes" :key="node._id">
      <div class="flex items-center gap-1 rounded-md px-1 py-1 text-sm transition hover:bg-slate-200/50">
        <button
          type="button"
          class="flex h-5 w-5 items-center justify-center rounded text-[10px] text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
          @click="toggle(node._id)"
          :class="{ 'invisible': !node.children.length }"
        >
          <span v-if="node.children.length">{{ isExpanded(node._id) ? '▼' : '▶' }}</span>
        </button>

        <RouterLink
          :to="`/spaces/${spaceId}/pages/${node._id}`"
          class="min-w-0 flex-1 truncate text-[13px] text-slate-600 transition-colors hover:text-slate-900"
          active-class="!text-slate-900 font-semibold"
        >
          {{ node.title }}
        </RouterLink>
      </div>

      <SidebarPageTreeNode
        v-if="node.children.length && isExpanded(node._id)"
        :nodes="node.children"
        :space-id="spaceId"
        :level="level + 1"
      />
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import type { PageTreeNode as TreeNode } from '../../types/models';

defineOptions({
  name: 'SidebarPageTreeNode',
});

interface Props {
  nodes: TreeNode[];
  spaceId: string;
  level?: number;
}

withDefaults(defineProps<Props>(), {
  level: 0,
});

const expanded = ref<Record<string, boolean>>({});

const isExpanded = (pageId: string): boolean => {
  if (expanded.value[pageId] === undefined) {
    return false; // Collapsed by default in sidebar
  }
  return expanded.value[pageId];
};

const toggle = (pageId: string): void => {
  expanded.value[pageId] = !isExpanded(pageId);
};
</script>