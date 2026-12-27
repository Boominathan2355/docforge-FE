<script setup lang="ts">
import type { Attachment } from '@/types';
import AttachmentUploader from './AttachmentUploader.vue';

withDefaults(
  defineProps<{
    attachments: Attachment[];
    canEdit?: boolean;
  }>(),
  {
    canEdit: true,
  },
);

const emit = defineEmits<{
  (e: 'upload', files: File[]): void;
  (e: 'remove', attachmentId: string): void;
}>();

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
</script>

<template>
  <section class="attachment-tray" aria-label="Document attachments">
    <div class="attachment-tray__header">
      <h3 class="attachment-tray__title">Attachments ({{ attachments.length }})</h3>
    </div>

    <AttachmentUploader v-if="canEdit" @upload="emit('upload', $event)" />

    <div v-if="attachments.length === 0" class="attachment-tray__empty">
      No files attached to this page.
    </div>

    <ul v-else class="attachment-tray__list">
      <li v-for="item in attachments" :key="item.id" class="attachment-tray__item card">
        <div class="attachment-tray__meta">
          <a :href="item.fileUrl" target="_blank" rel="noopener noreferrer" class="attachment-tray__name">
            {{ item.fileName }}
          </a>
          <span class="attachment-tray__size">{{ formatBytes(item.fileSize) }}</span>
        </div>
        <button
          v-if="canEdit"
          type="button"
          class="symbol-btn"
          aria-label="Remove attachment"
          @click="emit('remove', item.id)"
        >
          ×
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.attachment-tray {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  background: var(--bg-color);
  border-left: 1px solid var(--border-color);
  width: 300px;
  overflow-y: auto;
}

.attachment-tray__title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted-text);
}

.attachment-tray__empty {
  font-size: 12.5px;
  color: var(--muted-text);
  text-align: center;
  padding: 12px;
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-sm);
}

.attachment-tray__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.attachment-tray__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
}

.attachment-tray__meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.attachment-tray__name {
  font-size: 13px;
  font-weight: 600;
  color: var(--accent-color-strong);
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.attachment-tray__size {
  font-size: 11px;
  color: var(--muted-text);
}
</style>
