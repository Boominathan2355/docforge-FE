import { defineStore } from 'pinia';
import { commentApi } from '../services/comment.api';
import type { CommentNode } from '../types/models';

interface CommentsState {
  commentsByPage: Record<string, CommentNode[]>;
  isLoading: boolean;
  error: string | null;
}

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected comments error';
};

export const useCommentsStore = defineStore('comments', {
  state: (): CommentsState => ({
    commentsByPage: {},
    isLoading: false,
    error: null,
  }),

  actions: {
    async fetchComments(pageId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        const comments = await commentApi.list(pageId);
        this.commentsByPage[pageId] = comments;
        return comments;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async addComment(pageId: string, payload: { body: string; parentCommentId?: string }) {
      this.isLoading = true;
      this.error = null;

      try {
        await commentApi.create(pageId, payload);
        return this.fetchComments(pageId);
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async updateComment(pageId: string, commentId: string, body: string) {
      this.isLoading = true;
      this.error = null;

      try {
        await commentApi.update(commentId, { body });
        return this.fetchComments(pageId);
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async deleteComment(pageId: string, commentId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        await commentApi.remove(commentId);
        return this.fetchComments(pageId);
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
  },
});
