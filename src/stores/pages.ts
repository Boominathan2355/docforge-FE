import { defineStore } from 'pinia';
import { pageApi } from '../services/page.api';
import type {
  BreadcrumbItem,
  Page,
  PageTreeNode,
  PageVersion,
} from '../types/models';

interface PagesState {
  treeBySpace: Record<string, PageTreeNode[]>;
  currentPage: Page | null;
  versions: PageVersion[];
  breadcrumbs: BreadcrumbItem[];
  searchResults: Page[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
}

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected pages error';
};

export const usePagesStore = defineStore('pages', {
  state: (): PagesState => ({
    treeBySpace: {},
    currentPage: null,
    versions: [],
    breadcrumbs: [],
    searchResults: [],
    isLoading: false,
    isSaving: false,
    error: null,
  }),

  actions: {
    async fetchTree(spaceId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        const tree = await pageApi.listTree(spaceId);
        this.treeBySpace[spaceId] = tree;
        return tree;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async createPage(spaceId: string, payload: { title: string; content?: string; parentPageId?: string }) {
      this.isSaving = true;
      this.error = null;

      try {
        const page = await pageApi.create(spaceId, payload);
        await this.fetchTree(spaceId);
        return page;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isSaving = false;
      }
    },

    async fetchPage(pageId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        const page = await pageApi.get(pageId);
        this.currentPage = page;
        return page;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async updatePage(
      pageId: string,
      payload: { title?: string; content?: string; parentPageId?: string | null; changeSummary?: string },
    ) {
      this.isSaving = true;
      this.error = null;

      try {
        const page = await pageApi.update(pageId, payload);
        this.currentPage = page;
        await this.fetchTree(page.space);
        return page;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isSaving = false;
      }
    },

    async deletePage(pageId: string) {
      this.isSaving = true;
      this.error = null;

      try {
        const currentSpaceId = this.currentPage?.space;
        const result = await pageApi.remove(pageId);
        if (currentSpaceId) {
          await this.fetchTree(currentSpaceId);
        }
        this.currentPage = null;
        return result;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isSaving = false;
      }
    },

    async fetchVersions(pageId: string) {
      this.isLoading = true;
      this.error = null;

      try {
        this.versions = await pageApi.listVersions(pageId);
        return this.versions;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async restoreVersion(pageId: string, versionNumber: number) {
      this.isSaving = true;
      this.error = null;

      try {
        const page = await pageApi.restoreVersion(pageId, versionNumber);
        this.currentPage = page;
        await this.fetchVersions(pageId);
        await this.fetchTree(page.space);
        return page;
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isSaving = false;
      }
    },

    async fetchBreadcrumbs(pageId: string) {
      this.breadcrumbs = await pageApi.breadcrumbs(pageId);
      return this.breadcrumbs;
    },

    async search(spaceId: string, q: string) {
      if (!q.trim()) {
        this.searchResults = [];
        return this.searchResults;
      }

      this.searchResults = await pageApi.search(spaceId, { q, limit: 25 });
      return this.searchResults;
    },
  },
});
