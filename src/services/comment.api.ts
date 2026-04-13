import { apiClient } from './http';
import type { CommentNode } from '../types/models';

interface CreateCommentPayload {
  body: string;
  parentCommentId?: string;
}

interface UpdateCommentPayload {
  body: string;
}

export const commentApi = {
  async list(pageId: string): Promise<CommentNode[]> {
    const { data } = await apiClient.get<{ comments: CommentNode[] }>(`/pages/${pageId}/comments`);
    return data.comments;
  },

  async create(pageId: string, payload: CreateCommentPayload): Promise<CommentNode> {
    const { data } = await apiClient.post<{ comment: CommentNode }>(`/pages/${pageId}/comments`, payload);
    return data.comment;
  },

  async update(commentId: string, payload: UpdateCommentPayload): Promise<CommentNode> {
    const { data } = await apiClient.patch<{ comment: CommentNode }>(`/comments/${commentId}`, payload);
    return data.comment;
  },

  async remove(commentId: string): Promise<void> {
    await apiClient.delete(`/comments/${commentId}`);
  },
};
