import { apiClient } from './http';
import type {
  BreadcrumbItem,
  Page,
  PageTreeNode,
  PageVersion,
} from '../types/models';

interface CreatePagePayload {
  title: string;
  content?: string;
  parentPageId?: string;
}

interface UpdatePagePayload {
  title?: string;
  content?: string;
  parentPageId?: string | null;
  changeSummary?: string;
}

interface SearchPayload {
  q: string;
  limit?: number;
}

export const pageApi = {
  async listTree(spaceId: string, page = 1, limit = 50): Promise<{ nodes: PageTreeNode[]; pagination: any }> {
    const { data } = await apiClient.get(`/spaces/${spaceId}/pages/tree`, { params: { page, limit } });
    return data;
  },

  async getChildren(pageId: string, page = 1, limit = 50): Promise<{ nodes: PageTreeNode[]; pagination: any }> {
    const { data } = await apiClient.get(`/pages/${pageId}/children`, { params: { page, limit } });
    return data;
  },

  async create(spaceId: string, payload: CreatePagePayload): Promise<Page> {
    const { data } = await apiClient.post<{ page: Page }>(`/spaces/${spaceId}/pages`, payload);
    return data.page;
  },

  async get(pageId: string): Promise<Page> {
    const { data } = await apiClient.get<{ page: Page }>(`/pages/${pageId}`);
    return data.page;
  },

  async getBreadcrumbs(pageId: string): Promise<BreadcrumbItem[]> {
    const { data } = await apiClient.get<{ breadcrumbs: BreadcrumbItem[] }>(`/pages/${pageId}/breadcrumbs`);
    return data.breadcrumbs;
  },

  async update(pageId: string, payload: UpdatePagePayload): Promise<Page> {
    const { data } = await apiClient.patch<{ page: Page }>(`/pages/${pageId}`, payload);
    return data.page;
  },

  async remove(pageId: string): Promise<{ deletedCount: number }> {
    const { data } = await apiClient.delete<{ deletedCount: number }>(`/pages/${pageId}`);
    return data;
  },

  async listVersions(pageId: string): Promise<PageVersion[]> {
    const { data } = await apiClient.get<{ versions: PageVersion[] }>(`/pages/${pageId}/versions`);
    return data.versions;
  },

  async restoreVersion(pageId: string, versionNumber: number): Promise<Page> {
    const { data } = await apiClient.post<{ page: Page }>(
      `/pages/${pageId}/versions/${versionNumber}/restore`,
    );
    return data.page;
  },

  async search(spaceId: string, payload: SearchPayload): Promise<Page[]> {
    const queryParams = new URLSearchParams();
    queryParams.set('q', payload.q);
    if (payload.limit) {
      queryParams.set('limit', String(payload.limit));
    }

    const { data } = await apiClient.get<{ pages: Page[] }>(
      `/spaces/${spaceId}/pages/search?${queryParams.toString()}`,
    );

    return data.pages;
  },

  async breadcrumbs(pageId: string): Promise<BreadcrumbItem[]> {
    const { data } = await apiClient.get<{ breadcrumbs: BreadcrumbItem[] }>(`/pages/${pageId}/breadcrumbs`);
    return data.breadcrumbs;
  },
};
