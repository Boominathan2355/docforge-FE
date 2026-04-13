import { apiClient } from './http';
import type { AuthResponse, AuthenticatedUser } from '../types/models';

interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  async signup(payload: SignupPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/signup', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async refresh(refreshToken: string): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/refresh', {
      refreshToken,
    });
    return data;
  },

  async me(): Promise<AuthenticatedUser> {
    const { data } = await apiClient.get<{ user: AuthenticatedUser }>('/auth/me');
    return data.user;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/auth/logout', {
      refreshToken,
    });
  },
};
