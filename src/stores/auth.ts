import { defineStore } from 'pinia';
import { authApi } from '../services/auth.api';
import { tokenStorage } from '../services/tokenStorage';
import type { AuthenticatedUser, AuthResponse } from '../types/models';

interface AuthState {
  user: AuthenticatedUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isBootstrapped: boolean;
  isLoading: boolean;
  error: string | null;
}

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected authentication error';
};

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    isBootstrapped: false,
    isLoading: false,
    error: null,
  }),

  getters: {
    isAuthenticated: (state): boolean => {
      return Boolean(state.user && state.accessToken);
    },
  },

  actions: {
    applySession(response: AuthResponse) {
      this.user = response.user;
      this.accessToken = response.tokens.accessToken;
      this.refreshToken = response.tokens.refreshToken;
      tokenStorage.setTokens(response.tokens);
      this.error = null;
    },

    clearSession() {
      this.user = null;
      this.accessToken = null;
      this.refreshToken = null;
      tokenStorage.clear();
    },

    async bootstrap() {
      if (this.isBootstrapped) {
        return;
      }

      this.accessToken = tokenStorage.getAccessToken();
      this.refreshToken = tokenStorage.getRefreshToken();

      if (!this.accessToken || !this.refreshToken) {
        this.clearSession();
        this.isBootstrapped = true;
        return;
      }

      this.isLoading = true;
      try {
        this.user = await authApi.me();
      } catch {
        this.clearSession();
      } finally {
        this.isLoading = false;
        this.isBootstrapped = true;
      }
    },

    async signup(payload: { name: string; email: string; password: string }) {
      this.isLoading = true;
      this.error = null;

      try {
        const response = await authApi.signup(payload);
        this.applySession(response);
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async login(payload: { email: string; password: string }) {
      this.isLoading = true;
      this.error = null;

      try {
        const response = await authApi.login(payload);
        this.applySession(response);
      } catch (error) {
        this.error = extractErrorMessage(error);
        throw error;
      } finally {
        this.isLoading = false;
      }
    },

    async logout() {
      this.isLoading = true;

      try {
        if (this.refreshToken) {
          await authApi.logout(this.refreshToken);
        }
      } catch {
        // Ignore logout transport failures and always clear local session.
      } finally {
        this.clearSession();
        this.isLoading = false;
      }
    },
  },
});
