import { config, requireMerchantInternalApiKey } from '../config.js';
import { getAdminAccessToken, invalidateAdminAccessToken } from './authApi.js';

type AuthScheme = 'none' | 'internal' | 'admin-jwt';

function detectAuthScheme(path: string): AuthScheme {
  if (path.startsWith('/internal/')) return 'internal';
  if (path.startsWith('/api/v1/pg-admin/')) return 'admin-jwt';
  return 'none';
}

async function buildAuthHeaders(scheme: AuthScheme): Promise<Record<string, string>> {
  if (scheme === 'internal') {
    return { 'X-Internal-Api-Key': requireMerchantInternalApiKey() };
  }
  if (scheme === 'admin-jwt') {
    const token = await getAdminAccessToken();
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

async function requestOnce<T>(
  path: string,
  options: RequestInit,
  authHeaders: Record<string, string>,
): Promise<{ ok: true; data: T } | { ok: false; status: number; message: string; code: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const res = await fetch(`${config.merchantServiceUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...authHeaders,
        ...options.headers,
      },
    });

    const text = await res.text();
    const body = text ? JSON.parse(text) : null;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message: body?.message ?? res.statusText,
        code: body?.code ?? 'UNKNOWN',
      };
    }
    return { ok: true, data: body as T };
  } finally {
    clearTimeout(timeout);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const scheme = detectAuthScheme(path);
  const authHeaders = await buildAuthHeaders(scheme);

  let result = await requestOnce<T>(path, options, authHeaders);

  if (!result.ok && result.status === 401 && scheme === 'admin-jwt') {
    invalidateAdminAccessToken();
    const refreshed = await buildAuthHeaders(scheme);
    result = await requestOnce<T>(path, options, refreshed);
  }

  if (!result.ok) {
    throw new Error(`[${result.status} ${result.code}] ${result.message}`);
  }
  return result.data;
}

export async function getMerchant(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}`);
}

export async function listMerchants(page = 0, size = 20) {
  return request(`/api/v1/pg-admin/merchants?page=${page}&size=${size}&sort=merchantId,DESC`);
}

export async function activateMerchant(merchantId: number, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function rotateApiKey(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/api-key/rotate`, {
    method: 'PATCH',
  });
}

export async function validateApiKey(apiKey: string) {
  return request('/internal/v1/merchants/api-key/validate', {
    method: 'POST',
    body: JSON.stringify({ apiKey }),
  });
}

export async function getMerchantStatusHistory(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/status-history`);
}

export async function checkMerchantServiceHealth() {
  return request('/actuator/health');
}
