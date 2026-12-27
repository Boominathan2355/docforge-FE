import { useAuthStore } from '@/stores/auth.store';
import { useToast } from '@/composables/useToast';
import router from '@/router';

export interface BackendErrorPayload {
  message?: string;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStatusFallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Invalid request parameters';
    case 401:
      return 'Authentication required. Please sign in.';
    case 403:
      return 'You do not have permission to perform this action';
    case 404:
      return 'Requested resource was not found';
    case 409:
      return 'Resource conflict or duplicate entry';
    case 413:
      return 'Request payload is too large';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return status >= 500
        ? 'Server error occurred. Please try again later.'
        : `Request failed (HTTP ${status})`;
  }
}

export function extractApiError(
  payload: BackendErrorPayload | null | undefined,
  status: number,
  fallback?: string,
): ApiError {
  const message =
    payload?.error?.message ||
    payload?.message ||
    fallback ||
    getStatusFallbackMessage(status);
  const code = payload?.error?.code || `HTTP_${status}`;
  return new ApiError(message, status, code, payload?.error?.details);
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit & { skipAuthRefresh?: boolean; silentAuthRedirect?: boolean } = {},
): Promise<T> {
  const auth = useAuthStore();
  const { skipAuthRefresh, silentAuthRedirect, ...fetchOptions } = options;

  const buildHeaders = (): Record<string, string> => ({
    ...(fetchOptions.body && !(fetchOptions.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    ...(fetchOptions.headers as Record<string, string> | undefined),
  });

  let response: Response;
  try {
    response = await fetch(url, { ...fetchOptions, headers: buildHeaders() });
  } catch {
    throw new ApiError('Network error: unable to reach DocForge API server', 0, 'NETWORK_ERROR');
  }

  if (response.status === 401 && !skipAuthRefresh && url !== '/api/auth/login' && url !== '/api/auth/refresh') {
    const previousToken = auth.token;
    const refreshed = await auth.refreshToken();
    if (refreshed && refreshed !== previousToken) {
      try {
        response = await fetch(url, { ...fetchOptions, headers: buildHeaders() });
      } catch {
        throw new ApiError('Network error: unable to reach DocForge API server', 0, 'NETWORK_ERROR');
      }
    }
  }

  const data = (await response.json().catch(() => ({}))) as T & BackendErrorPayload;

  if (!response.ok) {
    const apiErr = extractApiError(data, response.status);
    if (response.status === 401 && !silentAuthRedirect && url !== '/api/auth/login') {
      auth.logout();
      const toast = useToast();
      toast.push(apiErr.message || 'Session expired. Please sign in again.', 'error');
      if (router.currentRoute.value.path !== '/login') {
        void router.push('/login');
      }
    }
    throw apiErr;
  }

  return data;
}
