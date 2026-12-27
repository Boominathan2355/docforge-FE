import type { User } from './domain';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface AuthResponse {
  user?: User;
  tokens?: AuthTokens;
  accessToken?: string;
  refreshToken?: string;
  data?: {
    user?: User;
    tokens?: AuthTokens;
    accessToken?: string;
    refreshToken?: string;
  };
}

export interface ApiFieldError {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  message: string;
  code?: string;
  statusCode?: number;
  errors?: ApiFieldError[] | Record<string, string[]>;
}
