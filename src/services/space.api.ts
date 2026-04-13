import { apiClient } from './http';
import type { Space, SpaceRole } from '../types/models';

interface CreateSpacePayload {
  name: string;
  key?: string;
  description?: string;
}

interface UpdateSpacePayload {
  name?: string;
  description?: string;
}

interface UpsertMemberPayload {
  userId: string;
  role: SpaceRole;
}

export const spaceApi = {
  async list(): Promise<Space[]> {
    const { data } = await apiClient.get<{ spaces: Space[] }>('/spaces');
    return data.spaces;
  },

  async get(spaceId: string): Promise<Space> {
    const { data } = await apiClient.get<{ space: Space }>(`/spaces/${spaceId}`);
    return data.space;
  },

  async create(payload: CreateSpacePayload): Promise<Space> {
    const { data } = await apiClient.post<{ space: Space }>('/spaces', payload);
    return data.space;
  },

  async update(spaceId: string, payload: UpdateSpacePayload): Promise<Space> {
    const { data } = await apiClient.patch<{ space: Space }>(`/spaces/${spaceId}`, payload);
    return data.space;
  },

  async remove(spaceId: string): Promise<void> {
    await apiClient.delete(`/spaces/${spaceId}`);
  },

  async upsertMember(spaceId: string, payload: UpsertMemberPayload): Promise<Space> {
    const { data } = await apiClient.post<{ space: Space }>(`/spaces/${spaceId}/members`, payload);
    return data.space;
  },

  async updateMember(spaceId: string, memberId: string, role: SpaceRole): Promise<Space> {
    const { data } = await apiClient.patch<{ space: Space }>(`/spaces/${spaceId}/members/${memberId}`, {
      role,
    });
    return data.space;
  },

  async removeMember(spaceId: string, memberId: string): Promise<void> {
    await apiClient.delete(`/spaces/${spaceId}/members/${memberId}`);
  },
};
