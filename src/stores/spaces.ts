import { defineStore } from 'pinia';
import { spaceApi } from '../services/space.api';
import type { Space } from '../types/models';

interface SpacesState {
  spaces: Space[];
  activeSpace: Space | null;
  isLoading: boolean;
  error: string | null;
}

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected spaces error';
};

export const useSpacesStore = defineStore('spaces', {
  state: (): SpacesState => ({
    spaces: [],
    activeSpace: null,
    isLoading: false,
    error: null,
  }),

  actions: {
    upsertSpace(space: Space) {
      const index = this.spaces.findIndex((entry) => entry._id === space._id);
      if (index >= 0) {
        this.spaces[index] = space;
      } else {
        this.spaces.unshift(space);
      }
    },

    async fetchSpaces() {
      this.isLoading = true;
      this.error = null;

      try {
        this.spaces = await spaceApi.list();
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async fetchSpace(spaceId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        const space = await spaceApi.get(spaceId);
        this.activeSpace = space;
        this.upsertSpace(space);
        return space;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async createSpace(payload: { name: string; key?: string; description?: string }) {
      this.isLoading = true;
      this.error = null;

      try {
        const space = await spaceApi.create(payload);
        this.upsertSpace(space);
        this.activeSpace = space;
        return space;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async updateSpace(spaceId: string, payload: { name?: string; description?: string }) {
      this.isLoading = true;
      this.error = null;

      try {
        const space = await spaceApi.update(spaceId, payload);
        this.upsertSpace(space);
        this.activeSpace = space;
        return space;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },
  },
});
