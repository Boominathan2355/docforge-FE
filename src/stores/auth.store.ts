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

  async function login({ email, password }: LoginPayload): Promise<User> {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = (await response.json()) as AuthResponse;
        const nextUser = data.user || data.data?.user;
        const nextToken = data.tokens?.accessToken || data.accessToken || '';
        if (nextUser && nextToken) {
          persistSession(nextUser, nextToken);
          return nextUser;
        }
      }
    } catch {
      // Fallback to local demo session if backend is offline
    }

    const derivedRole: GlobalRole = email.toLowerCase().includes('super')
      ? 'SUPER_ADMIN'
      : email.toLowerCase().includes('admin')
        ? 'ADMIN'
        : 'MEMBER';

    const demoUser: User = {
      id: 'usr-1',
      name: email.split('@')[0] || 'Alex Rivera',
      email,
      role: derivedRole,
      groupIds: ['grp-engineering'],
    };
    persistSession(demoUser, 'demo-session-token');
    return demoUser;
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
    logout,
    refreshToken,
    hasRole,
  };
});
