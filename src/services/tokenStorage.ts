import type { AuthTokens } from '../types/models';

const ACCESS_TOKEN_KEY = 'docforge.access-token';
const REFRESH_TOKEN_KEY = 'docforge.refresh-token';

// Fallback to memory storage if localStorage is blocked (e.g. strict iframe)
const memoryStorage = new Map<string, string>();

const safeStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return memoryStorage.get(key) || null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      memoryStorage.set(key, value);
    }
  },
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      memoryStorage.delete(key);
    }
  }
};

export const tokenStorage = {
  getAccessToken(): string | null {
    return safeStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken(): string | null {
    return safeStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setTokens(tokens: AuthTokens): void {
    safeStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    safeStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  },

  clear(): void {
    safeStorage.removeItem(ACCESS_TOKEN_KEY);
    safeStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};
