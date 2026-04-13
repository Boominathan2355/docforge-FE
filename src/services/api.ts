import axios, { type AxiosError } from 'axios';
import type { Space, Page, PageTreeNode } from '../types/models';
import { tokenStorage } from './tokenStorage';

// 1. Reusable instance with baseURL config
export const api = axios.create({
  baseURL: '/api', // Can also be driven by import.meta.env.VITE_BACKEND_URL
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. Request Interceptor for auth
api.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 3. Error Handling Interceptor
api.interceptors.response.use(
  (response) => response.data, // Strip out axios wrapper, return clean responses
  (error: AxiosError<{ message?: string }>) => {
    const message = error.response?.data?.message || error.message || 'An unexpected error occurred';
    console.error('[API Error]:', message);
    
    // Potentially trigger global error state/toast here
    return Promise.reject(new Error(message));
  }
);

// 4. API Service Layer Functions
export const ApiService = {
  getSpaces: async (): Promise<Space[]> => {
    const data = await api.get<{ spaces: Space[] }>('/spaces');
    return data.spaces;
  },

  getRootPages: async (spaceId: string): Promise<PageTreeNode[]> => {
    // Assuming listTree endpoint returns nodes array from the previous refactor
    const data = await api.get<{ nodes: PageTreeNode[] }>(`/spaces/${spaceId}/pages/tree`);
    return data.nodes;
  },

  getPage: async (pageId: string): Promise<Page> => {
    const data = await api.get<{ page: Page }>(`/pages/${pageId}`);
    return data.page;
  },

  getChildren: async (pageId: string): Promise<PageTreeNode[]> => {
    const data = await api.get<{ nodes: PageTreeNode[] }>(`/pages/${pageId}/children`);
    return data.nodes;
  }
};
