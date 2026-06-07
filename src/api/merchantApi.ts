import { config } from '../config.js';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const res = await fetch(`${config.merchantServiceUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...options.headers,
      },
    });

    const text = await res.text();
    const body = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const msg = body?.message ?? res.statusText;
      const code = body?.code ?? 'UNKNOWN';
      throw new Error(`[${res.status} ${code}] ${msg}`);
    }

    return body as T;
  } finally {
    clearTimeout(timeout);
  }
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
