<template>
  <ul class="space-y-3">
    <li
      v-for="comment in comments"
      :key="comment._id"
      class="rounded-xl border border-[var(--border-color)] bg-white p-3"
    >
      <div class="mb-2 flex items-center justify-between gap-2">
        <p class="text-sm font-semibold text-[var(--ink-color)]">{{ comment.createdBy?.name || 'Unknown' }}</p>
        <p class="text-xs text-[var(--muted-text)]">{{ formatDate(comment.createdAt) }}</p>
      </div>

      <p class="whitespace-pre-wrap text-sm text-[var(--ink-color)]" :class="comment.isDeleted ? 'italic text-[var(--muted-text)]' : ''">
        {{ comment.body }}
      </p>

      <div class="mt-2">
        <button
          type="button"
          class="text-xs font-semibold text-[var(--accent-color-strong)] hover:underline"
          @click="emit('reply', comment._id)"
        >
          Reply
        </button>
      </div>

      <div v-if="comment.replies.length" class="mt-3 border-l border-[var(--border-color)] pl-3">
        <CommentThread :comments="comment.replies" @reply="emit('reply', $event)" />
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { CommentNode } from '../../types/models';

defineOptions({
  name: 'CommentThread',
});

interface Props {
  comments: CommentNode[];
}

defineProps<Props>();

const emit = defineEmits<{
  (event: 'reply', parentCommentId: string): void;
}>();

const formatDate = (value: string): string => {
  return new Date(value).toLocaleString();
};
</script>
