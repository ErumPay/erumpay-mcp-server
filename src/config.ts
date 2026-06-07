// [be] 나영은 260608 0318 | MCP 서버 전역 설정. 환경변수에서 서비스 URL과 API Key를 읽어온다.
// ERUMPAY_API_KEY는 결제 도구(payment_get 등)에만 필요하며, 가맹점 도구는 API Key 없이 동작한다.
export const config = {
  paymentServiceUrl: (process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:8083').replace(/\/+$/, ''),
  merchantServiceUrl: (process.env.MERCHANT_SERVICE_URL ?? 'http://localhost:8094').replace(/\/+$/, ''),
  erumpayApiKey: process.env.ERUMPAY_API_KEY ?? '',
  timeoutMs: Number(process.env.REQUEST_TIMEOUT_MS ?? 10_000),
};

// [be] 나영은 260608 0318 | 결제 도구 호출 전 API Key 존재 여부를 검증한다. 미설정 시 즉시 오류를 던져 AI가 원인을 인지하게 한다.
export function requireApiKey(): string {
  if (!config.erumpayApiKey) {
    throw new Error('ERUMPAY_API_KEY 환경변수가 설정되지 않았습니다. 결제 생성/조회/취소에 필요합니다.');
  }
  return config.erumpayApiKey;
}
