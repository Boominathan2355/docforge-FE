<script setup lang="ts">
import { computed } from 'vue';
import type { ContentFormat, ResourceRole } from '@/types';
import RoleBadge from '@/components/shell/RoleBadge.vue';

const props = withDefaults(
  defineProps<{
    title: string;
    format: ContentFormat;
    effectiveRole?: ResourceRole | null;
    canEdit?: boolean;
    canManage?: boolean;
    isEditing?: boolean;
    createdBy?: string;
    updatedBy?: string;
    updatedAt?: string;
    commentCount?: number;
    attachmentCount?: number;
  }>(),
  {
    effectiveRole: 'EDITOR',
    canEdit: true,
    canManage: false,
    isEditing: false,
    createdBy: '',
    updatedBy: '',
    updatedAt: '',
    commentCount: 0,
    attachmentCount: 0,
  },
);

const emit = defineEmits<{
  (e: 'update:title', value: string): void;
  (e: 'open-permissions'): void;
  (e: 'open-history'): void;
  (e: 'toggle-comments'): void;
  (e: 'toggle-attachments'): void;
  (e: 'start-edit'): void;
  (e: 'cancel-edit'): void;
  (e: 'update'): void;
  (e: 'add-page'): void;
  (e: 'add-subpage'): void;
}>();

const formattedUpdatedAt = computed<string>(() => {
  if (!props.updatedAt) return 'just now';
  const date = new Date(props.updatedAt);
  if (Number.isNaN(date.getTime())) return props.updatedAt;
  return date.toLocaleString();
});

function handleTitleInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  emit('update:title', target.value);
}
</script>

<template>
  <div class="doc-meta">
    <div class="doc-meta__left">
      <div class="doc-meta__title-wrap">
        <input
          v-if="isEditing && canEdit"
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
      <div class="doc-meta__audit">
        <span>Created by <strong>{{ createdBy }}</strong></span>
        <span aria-hidden="true">·</span>
        <span>Last edited by <strong>{{ updatedBy }}</strong></span>
        <span aria-hidden="true">·</span>
        <time>{{ formattedUpdatedAt }}</time>
      </div>
    </div>

    <div class="doc-meta__actions">
      <button type="button" class="btn btn--sm" @click="emit('toggle-comments')">
        Comments ({{ commentCount }})
      </button>
      <button type="button" class="btn btn--sm" @click="emit('toggle-attachments')">
        Files ({{ attachmentCount }})
      </button>
      <button type="button" class="btn btn--sm" @click="emit('open-history')">
        History
      </button>
      <button
        v-if="canManage"
        type="button"
        class="btn btn--sm"
        @click="emit('open-permissions')"
      >
        Permissions
      </button>
      <button
        v-if="canEdit"
        type="button"
        class="btn btn--sm"
        @click="emit('add-page')"
      >
        + Add
      </button>
      <button
        v-if="canEdit"
        type="button"
        class="btn btn--sm"
        @click="emit('add-subpage')"
      >
        + Sub-page
      </button>
      <button
        v-if="canEdit && !isEditing"
        type="button"
        class="btn btn--primary btn--sm"
        @click="emit('start-edit')"
      >
        Edit
      </button>
      <button
        v-else-if="canEdit && isEditing"
        type="button"
        class="btn btn--sm"
        @click="emit('cancel-edit')"
      >
        Cancel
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

.doc-meta__left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 240px;
}

.doc-meta__title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.doc-meta__audit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted-text);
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
