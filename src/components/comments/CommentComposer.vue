<script setup lang="ts">
import { ref } from 'vue';

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    submitLabel?: string;
    disabled?: boolean;
  }>(),
  {
    placeholder: 'Add a comment... Use @username to mention',
    submitLabel: 'Post',
    disabled: false,
  },
);

const emit = defineEmits<{
  (e: 'submit', body: string): void;
}>();

const body = ref<string>('');

function handleSubmit(): void {
  const trimmed = body.value.trim();
  if (!trimmed || props.disabled) return;
  emit('submit', trimmed);
  body.value = '';
}
</script>

<template>
  <form class="comment-composer" @submit.prevent="handleSubmit">
    <textarea
      v-model="body"
      class="field-textarea comment-composer__input"
      rows="2"
      :placeholder="placeholder"
      :disabled="disabled"
    />
    <div class="comment-composer__actions">
      <button type="submit" class="btn btn--primary btn--sm" :disabled="disabled || !body.trim()">
        {{ submitLabel }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.comment-composer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-composer__input {
  resize: vertical;
  font-size: 13px;
}

.comment-composer__actions {
  display: flex;
  justify-content: flex-end;
}
</style>
