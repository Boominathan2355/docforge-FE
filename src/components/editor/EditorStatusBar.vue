<script setup lang="ts">
import { computed } from 'vue';
import type { ContentFormat, DocumentStats, SaveState } from '@/types';

const props = defineProps<{
  saveState: SaveState;
  stats: DocumentStats;
  format: ContentFormat;
  lastSavedAt?: string;
}>();

const statusLabel = computed<string>(() => {
  if (props.saveState === 'saving') return 'Saving draft...';
  if (props.saveState === 'error') return 'Save failed';
  return 'All changes saved';
});
</script>

<template>
  <footer class="editor-status">
    <div class="editor-status__left">
      <span class="editor-status__dot" :class="`editor-status__dot--${saveState}`" aria-hidden="true" />
      <span>{{ statusLabel }}</span>
      <span v-if="lastSavedAt" class="editor-status__muted">• {{ new Date(lastSavedAt).toLocaleTimeString() }}</span>
    </div>

    <div class="editor-status__right">
      <span>{{ stats.words }} words</span>
      <span>•</span>
      <span>{{ stats.chars }} chars</span>
      <span>•</span>
      <span>{{ stats.lines }} lines</span>
      <span class="chip">{{ format.toUpperCase() }}</span>
    </div>
  </footer>
</template>

<style scoped>
.editor-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 7px 14px;
  border-top: 1px solid var(--border-color);
  background: var(--surface-subtle);
  font-size: 12px;
  color: var(--muted-text);
}

.editor-status__left,
.editor-status__right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.editor-status__dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--accent-color);
}

.editor-status__dot--saving {
  background: var(--muted-text);
}

.editor-status__dot--error {
  background: var(--ink-color);
}

.editor-status__muted {
  color: var(--muted-text);
}
</style>
