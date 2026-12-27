<script setup lang="ts">
import { ref } from 'vue';
import type { Comment } from '@/types';
import CommentComposer from './CommentComposer.vue';

const props = defineProps<{
  comment: Comment;
  replies: Comment[];
  canDelete?: boolean;
}>();

const emit = defineEmits<{
  (e: 'reply', payload: { parentId: string; body: string }): void;
  (e: 'delete', commentId: string): void;
}>();

const replying = ref<boolean>(false);

function handleReply(body: string): void {
  replying.value = false;
  emit('reply', { parentId: props.comment.id, body });
}

interface BodySegment {
  text: string;
  isMention: boolean;
}

function splitMentions(text: string): BodySegment[] {
  const parts = String(text || '').split(/(@[a-zA-Z0-9._-]+(?:@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})?)/g);
  return parts
    .filter((p) => p.length > 0)
    .map((p) => ({
      text: p,
      isMention: /^@[a-zA-Z0-9._-]+(?:@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})?$/.test(p),
    }));
}
</script>

<template>
  <div class="comment-thread card">
    <div class="comment-thread__head">
      <span class="comment-thread__author">{{ comment.createdBy }}</span>
      <span class="comment-thread__time">
        {{ comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : 'Just now' }}
      </span>
    </div>
    <p class="comment-thread__body">
      <template v-for="(seg, idx) in splitMentions(comment.body)" :key="idx">
        <span v-if="seg.isMention" class="comment-thread__mention">{{ seg.text }}</span>
        <template v-else>{{ seg.text }}</template>
      </template>
    </p>
    <div class="comment-thread__actions">
      <button type="button" class="symbol-btn" @click="replying = !replying">
        {{ replying ? 'Cancel' : 'Reply' }}
      </button>
      <button
        v-if="canDelete"
        type="button"
        class="symbol-btn"
        @click="emit('delete', comment.id)"
      >
        Delete
      </button>
    </div>

    <div v-if="replying" class="comment-thread__composer">
      <CommentComposer
        placeholder="Write a reply... Use @username to mention"
        submit-label="Reply"
        @submit="handleReply"
      />
    </div>

    <div v-if="replies.length > 0" class="comment-thread__replies">
      <div v-for="reply in replies" :key="reply.id" class="comment-thread__reply">
        <div class="comment-thread__head">
          <span class="comment-thread__author">{{ reply.createdBy }}</span>
          <button
            v-if="canDelete"
            type="button"
            class="symbol-btn"
            aria-label="Delete reply"
            @click="emit('delete', reply.id)"
          >
            ×
          </button>
        </div>
        <p class="comment-thread__body">
          <template v-for="(seg, idx) in splitMentions(reply.body)" :key="idx">
            <span v-if="seg.isMention" class="comment-thread__mention">{{ seg.text }}</span>
            <template v-else>{{ seg.text }}</template>
          </template>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comment-thread {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.comment-thread__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.comment-thread__author {
  font-size: 12.5px;
  font-weight: 700;
}

.comment-thread__time {
  font-size: 11px;
  color: var(--muted-text);
}

.comment-thread__body {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
}

.comment-thread__actions {
  display: flex;
  gap: 6px;
}

.comment-thread__composer {
  margin-top: 4px;
}

.comment-thread__replies {
  margin-top: 6px;
  padding-left: 12px;
  border-left: 2px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-thread__reply {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.comment-thread__mention {
  color: var(--accent-color-strong);
  background: color-mix(in srgb, var(--accent-color) 14%, transparent);
  border-radius: var(--radius-sm);
  padding: 0 4px;
  font-weight: 600;
}
</style>
