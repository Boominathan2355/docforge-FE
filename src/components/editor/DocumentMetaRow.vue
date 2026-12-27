<script setup lang="ts">
import type { ContentFormat, ResourceRole } from '@/types';
import RoleBadge from '@/components/shell/RoleBadge.vue';

withDefaults(
  defineProps<{
    title: string;
    format: ContentFormat;
    effectiveRole?: ResourceRole | null;
    canEdit?: boolean;
    commentCount?: number;
    attachmentCount?: number;
  }>(),
  {
    effectiveRole: 'EDITOR',
    canEdit: true,
    commentCount: 0,
    attachmentCount: 0,
  },
);

const emit = defineEmits<{
  (e: 'update:title', value: string): void;
  (e: 'open-permissions'): void;
  (e: 'toggle-comments'): void;
  (e: 'toggle-attachments'): void;
  (e: 'publish'): void;
}>();

function handleTitleInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  emit('update:title', target.value);
}
</script>

<template>
  <div class="doc-meta">
    <div class="doc-meta__title-wrap">
      <input
        v-if="canEdit"
        type="text"
        class="doc-meta__title-input"
        :value="title"
        aria-label="Document title"
        placeholder="Untitled Document"
        @input="handleTitleInput"
      />
      <h1 v-else class="doc-meta__title-text">{{ title || 'Untitled Document' }}</h1>
      <span class="chip chip--accent">{{ format.toUpperCase() }}</span>
      <RoleBadge v-if="effectiveRole" :role="effectiveRole" />
    </div>

    <div class="doc-meta__actions">
      <button type="button" class="btn btn--sm" @click="emit('toggle-comments')">
        Comments ({{ commentCount }})
      </button>
      <button type="button" class="btn btn--sm" @click="emit('toggle-attachments')">
        Files ({{ attachmentCount }})
      </button>
      <button type="button" class="btn btn--sm" @click="emit('open-permissions')">
        Permissions
      </button>
      <button
        v-if="canEdit"
        type="button"
        class="btn btn--primary btn--sm"
        @click="emit('publish')"
      >
        Publish
      </button>
    </div>
  </div>
</template>

<style scoped>
.doc-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 16px;
  background: var(--panel-color);
  border-bottom: 1px solid var(--border-color);
}

.doc-meta__title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 240px;
}

.doc-meta__title-input {
  flex: 1;
  min-width: 160px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  color: var(--ink-color);
  padding: 4px 8px;
}

.doc-meta__title-input:focus-visible {
  border-color: var(--accent-color);
  background: var(--bg-color);
}

.doc-meta__title-text {
  margin: 0;
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
}

.doc-meta__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
