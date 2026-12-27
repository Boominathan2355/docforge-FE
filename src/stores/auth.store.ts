import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type { AuthResponse, GlobalRole, LoginPayload, User } from '@/types';

const STORAGE_KEY_TOKEN = 'docforge_access_token';
const STORAGE_KEY_USER = 'docforge_user';

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem(STORAGE_KEY_TOKEN) || '');
  const user = ref<User | null>(readStoredUser());

  const role = computed<GlobalRole>(() => user.value?.role || 'MEMBER');
  const isAuthenticated = computed<boolean>(() => Boolean(token.value && user.value));

  function persistSession(nextUser: User, nextToken: string): void {
    user.value = nextUser;
    token.value = nextToken;
    localStorage.setItem(STORAGE_KEY_TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(nextUser));
  }

  async function login({ username, password }: LoginPayload): Promise<User> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    const data = (await response.json().catch(() => ({}))) as AuthResponse & { message?: string };
    if (!response.ok) {
      throw new Error(data.message || 'Invalid credentials');
    }

    const nextUser = data.user || data.data?.user;
    const nextToken = data.tokens?.accessToken || data.accessToken || '';
    if (!nextUser || !nextToken) {
      throw new Error('Authentication response missing user or token');
    }

    persistSession(nextUser, nextToken);
    return nextUser;
  }

  async function bootstrapSuperAdmin(payload: {
    name?: string;
    username: string;
    password: string;
  }): Promise<User> {
    const response = await fetch('/api/auth/bootstrap-super-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as AuthResponse & { message?: string };
    if (!response.ok) {
      throw new Error(data.message || 'Unable to create Super Admin');
    }

    const nextUser = data.user || data.data?.user;
    const nextToken = data.tokens?.accessToken || data.accessToken || '';
    if (!nextUser || !nextToken) {
      throw new Error('Authentication response missing user or token');
    }

    persistSession(nextUser, nextToken);
    return nextUser;
  }

  function logout(): void {
    user.value = null;
    token.value = '';
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem(STORAGE_KEY_USER);
  }

  async function refreshToken(): Promise<string | null> {
    if (!token.value) return null;
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.ok) {
        const data = (await response.json()) as AuthResponse;
        if (data.tokens?.accessToken) {
          token.value = data.tokens.accessToken;
          localStorage.setItem(STORAGE_KEY_TOKEN, token.value);
        }
      }
    } catch {
      // Keep current session when offline
    }
    return token.value;
  }

  function hasRole(targetRole: GlobalRole): boolean {
    return role.value === targetRole;
  }

  return {
    user,
    role,
    token,
    isAuthenticated,
    login,
    bootstrapSuperAdmin,
    logout,
    refreshToken,
    hasRole,
  };
});
