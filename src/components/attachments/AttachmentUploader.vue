<script setup lang="ts">
import { ref } from 'vue';

withDefaults(
  defineProps<{
    disabled?: boolean;
  }>(),
  {
    disabled: false,
  },
);

const emit = defineEmits<{
  (e: 'upload', files: File[]): void;
}>();

const dragging = ref<boolean>(false);
const inputRef = ref<HTMLInputElement | null>(null);

function handleFiles(fileList: FileList | null): void {
  if (!fileList || fileList.length === 0) return;
  emit('upload', Array.from(fileList));
}

function handleChange(event: Event): void {
  const target = event.target as HTMLInputElement;
  handleFiles(target.files);
  target.value = '';
}

function handleDrop(event: DragEvent): void {
  dragging.value = false;
  handleFiles(event.dataTransfer?.files || null);
}
</script>

<template>
  <div
    class="uploader"
    :class="{ 'uploader--dragging': dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="handleDrop"
  >
    <input
      ref="inputRef"
      type="file"
      multiple
      class="sr-only"
      :disabled="disabled"
      @change="handleChange"
    />
    <span class="uploader__text">Drop files here or</span>
    <button
      type="button"
      class="btn btn--sm"
      :disabled="disabled"
      @click="inputRef?.click()"
    >
      Browse
    </button>
  </div>
</template>

<style scoped>
.uploader {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-md);
  background: var(--surface-subtle);
  font-size: 12.5px;
  color: var(--muted-text);
}

.uploader--dragging {
  border-color: var(--accent-color);
  background: var(--accent-soft);
}
</style>
