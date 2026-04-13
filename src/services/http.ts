import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { tokenStorage } from './tokenStorage';
import type { AuthResponse } from '../types/models';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const refreshClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

let isRefreshing = false;
let refreshQueue: Array<(token: string | null) => void> = [];

const flushRefreshQueue = (token: string | null): void => {
  for (const resolve of refreshQueue) {
    resolve(token);
  }
  refreshQueue = [];
};

const requestTokenRefresh = async (): Promise<string | null> => {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await refreshClient.post<AuthResponse>('/auth/refresh', {
      refreshToken,
    });

    tokenStorage.setTokens(response.data.tokens);
    return response.data.tokens.accessToken;
  } catch {
    tokenStorage.clear();
    return null;
  }
};

apiClient.interceptors.request.use((config) => {
  const accessToken = tokenStorage.getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig;
    const requestUrl = originalRequest?.url ?? '';

    if (
      !originalRequest ||
      originalRequest._retry ||
      error.response?.status !== 401 ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/signup') ||
      requestUrl.includes('/auth/refresh')
    ) {
      throw error;
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      const queuedToken = await new Promise<string | null>((resolve) => {
        refreshQueue.push(resolve);
      });

      if (!queuedToken) {
        throw error;
      }

      originalRequest.headers.Authorization = `Bearer ${queuedToken}`;
      return apiClient(originalRequest);
    }

    isRefreshing = true;
    const newToken = await requestTokenRefresh();
    isRefreshing = false;
    flushRefreshQueue(newToken);

    if (!newToken) {
      throw error;
    }

    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(originalRequest);
  },
);
