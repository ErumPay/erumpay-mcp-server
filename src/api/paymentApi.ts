// [be] 나영은 260608 0318 | payment-service HTTP 클라이언트. MCP 도구에서 결제 관련 API를 호출할 때 이 모듈을 거친다.
// 모든 요청은 타임아웃이 적용되며, 비정상 응답은 에러 코드와 메시지를 포함한 Error를 던진다.
import { config, requireApiKey } from '../config.js';

// [be] 나영은 260608 0318 | payment-service 공통 HTTP 요청 함수. 타임아웃 제어와 에러 파싱을 담당한다.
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

// [be] 나영은 260608 0318 | Bearer 인증 헤더를 생성한다. payment-service 가맹점 API는 모두 이 헤더가 필요하다.
function bearerHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` };
}

// [be] 나영은 260608 0318 | 가맹점 소유 결제를 paymentId로 단건 조회한다. GET /api/v1/merchant/payments/{paymentId}
export async function getPayment(paymentId: number) {
  const apiKey = requireApiKey();
  return request(`/api/v1/merchant/payments/${paymentId}`, {
    headers: bearerHeaders(apiKey),
  });
}

// [be] 나영은 260608 0318 | 테스트 결제를 생성한다. POST /api/v1/merchant/payments
// idempotencyKey를 같은 값으로 재호출하면 기존 결제를 그대로 반환하므로 중복 생성되지 않는다.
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

// [be] 나영은 260608 0318 | 결제를 취소한다. POST /api/v1/merchant/payments/{paymentId}/cancel
// PAID 상태 결제만 취소 가능하며, 이미 취소된 결제는 멱등 성공으로 응답된다.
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

// [be] 나영은 260608 0318 | payment-service 헬스 체크. GET /actuator/health
export async function checkPaymentServiceHealth() {
  return request('/actuator/health');
}
