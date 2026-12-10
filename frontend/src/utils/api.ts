export const DEPLOYED_BACKEND_URL = 'https://techithon-27.onrender.com';

export function resolveApiBaseUrl(
  configuredUrl: string | undefined = import.meta.env.VITE_API_URL,
): string {
  const normalized = configuredUrl?.trim().replace(/\/+$/, '');
  return normalized || DEPLOYED_BACKEND_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  return fetch(buildApiUrl(path), {
    ...init,
    credentials: init.credentials ?? 'include',
    headers,
  });
}
