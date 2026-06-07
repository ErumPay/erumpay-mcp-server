// [be] 나영은 260608 0318 | merchant-service HTTP 클라이언트. pg-admin 내부 API를 호출하며 API Key 인증이 필요 없다.
// 가맹점 생성/조회/상태변경/API Key 관리 등 운영 기능을 담당한다.
import { config } from '../config.js';

// [be] 나영은 260608 0318 | merchant-service 공통 HTTP 요청 함수. 타임아웃 제어와 에러 파싱을 담당한다.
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

// [be] 나영은 260608 0318 | 가맹점 단건 조회. GET /api/v1/pg-admin/merchants/{merchantId}
export async function getMerchant(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}`);
}

// [be] 나영은 260608 0318 | 가맹점 목록 페이징 조회. GET /api/v1/pg-admin/merchants?page=&size=&sort=merchantId,DESC
export async function listMerchants(page = 0, size = 20) {
  return request(`/api/v1/pg-admin/merchants?page=${page}&size=${size}&sort=merchantId,DESC`);
}

// [be] 나영은 260608 0318 | 가맹점 상태 변경. PATCH /api/v1/pg-admin/merchants/{merchantId}/status
// 신규 가맹점은 DRAFT로 생성되므로, 실제 사용 전 반드시 ACTIVE로 변경해야 API Key 인증이 통과된다.
export async function activateMerchant(merchantId: number, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// [be] 나영은 260608 0318 | API Key를 재발급한다. PATCH /api/v1/pg-admin/merchants/{merchantId}/api-key/rotate
// 기존 키는 즉시 무효화되므로 가맹점에 새 키를 전달해야 한다.
export async function rotateApiKey(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/api-key/rotate`, {
    method: 'PATCH',
  });
}

// [be] 나영은 260608 0318 | API Key 유효성 검증. POST /internal/v1/merchants/api-key/validate
// 가맹점 상태(ACTIVE)와 API Key 상태(ACTIVE)를 모두 확인한다. 원문 노출 없이 유효 여부만 반환한다.
export async function validateApiKey(apiKey: string) {
  return request('/internal/v1/merchants/api-key/validate', {
    method: 'POST',
    body: JSON.stringify({ apiKey }),
  });
}

// [be] 나영은 260608 0318 | 가맹점 상태 변경 이력 조회. GET /api/v1/pg-admin/merchants/{merchantId}/status-history
export async function getMerchantStatusHistory(merchantId: number) {
  return request(`/api/v1/pg-admin/merchants/${merchantId}/status-history`);
}

// [be] 나영은 260608 0318 | merchant-service 헬스 체크. GET /actuator/health
export async function checkMerchantServiceHealth() {
  return request('/actuator/health');
}
