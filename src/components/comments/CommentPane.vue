<script setup lang="ts">
import { computed } from 'vue';
import type { Comment } from '@/types';
import CommentComposer from './CommentComposer.vue';
import CommentThread from './CommentThread.vue';

const props = withDefaults(
  defineProps<{
    comments: Comment[];
    canComment?: boolean;
  }>(),
  {
    canComment: true,
  },
);

const emit = defineEmits<{
  (e: 'create', payload: { body: string; parentId?: string | null }): void;
  (e: 'delete', commentId: string): void;
}>();

const rootComments = computed<Comment[]>(() =>
  props.comments.filter((c) => !c.parentComment && !c.isDeleted),
);

function repliesFor(parentId: string): Comment[] {
  return props.comments.filter((c) => c.parentComment === parentId && !c.isDeleted);
}
</script>

<template>
  <section class="comment-pane" aria-label="Document comments">
    <div class="comment-pane__header">
      <h3 class="comment-pane__title">Comments ({{ rootComments.length }})</h3>
    </div>

    <CommentComposer
      v-if="canComment"
      @submit="(body) => emit('create', { body, parentId: null })"
    />

    <div v-if="rootComments.length === 0" class="comment-pane__empty">
      No comments yet. Start a review thread above.
    </div>

    <div class="comment-pane__list">
      <CommentThread
        v-for="comment in rootComments"
        :key="comment.id"
        :comment="comment"
        :replies="repliesFor(comment.id)"
        :can-delete="canComment"
        @reply="({ parentId, body }) => emit('create', { body, parentId: parentId || comment.id })"
        @delete="emit('delete', $event)"
      />
    </div>
  </section>
</template>

<style scoped>
.comment-pane {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  background: var(--bg-color);
  border-left: 1px solid var(--border-color);
  width: 320px;
  overflow-y: auto;
}

.comment-pane__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.comment-pane__title {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--muted-text);
}

.comment-pane__empty {
  font-size: 12.5px;
  color: var(--muted-text);
  padding: 12px;
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-sm);
  text-align: center;
}

.comment-pane__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
