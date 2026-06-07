export const config = {
  paymentServiceUrl: (process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:8083').replace(/\/+$/, ''),
  merchantServiceUrl: (process.env.MERCHANT_SERVICE_URL ?? 'http://localhost:8094').replace(/\/+$/, ''),
  erumpayApiKey: process.env.ERUMPAY_API_KEY ?? '',
  timeoutMs: Number(process.env.REQUEST_TIMEOUT_MS ?? 10_000),
};

export function requireApiKey(): string {
  if (!config.erumpayApiKey) {
    throw new Error('ERUMPAY_API_KEY 환경변수가 설정되지 않았습니다. 결제 생성/조회/취소에 필요합니다.');
  }
  return config.erumpayApiKey;
}
