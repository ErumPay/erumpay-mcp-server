import { config, requireApiKey } from '../config.js';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const res = await fetch(`${config.paymentServiceUrl}${path}`, {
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

function bearerHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` };
}

export async function getPayment(paymentId: number) {
  const apiKey = requireApiKey();
  return request(`/api/v1/merchant/payments/${paymentId}`, {
    headers: bearerHeaders(apiKey),
  });
}

export async function createTestPayment(params: {
  amount: number;
  orderName: string;
  channel: 'ONLINE' | 'OFFLINE';
  successUrl?: string;
  failUrl?: string;
  idempotencyKey?: string;
}) {
  const apiKey = requireApiKey();
  const { idempotencyKey, ...body } = params;
  return request('/api/v1/merchant/payments', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      ...bearerHeaders(apiKey),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
  });
}

export async function cancelPayment(paymentId: number, idempotencyKey?: string) {
  const apiKey = requireApiKey();
  return request(`/api/v1/merchant/payments/${paymentId}/cancel`, {
    method: 'POST',
    headers: {
      ...bearerHeaders(apiKey),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
  });
}

export async function checkPaymentServiceHealth() {
  return request('/actuator/health');
}
