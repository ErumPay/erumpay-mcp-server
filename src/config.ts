export const config = {
  paymentServiceUrl: (process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:8083').replace(/\/+$/, ''),
  merchantServiceUrl: (process.env.MERCHANT_SERVICE_URL ?? 'http://localhost:8094').replace(/\/+$/, ''),
  pgAuthServiceUrl: (process.env.PG_AUTH_SERVICE_URL ?? 'http://localhost:8091').replace(/\/+$/, ''),
  erumpayApiKey: process.env.ERUMPAY_API_KEY ?? '',
  adminLoginId: process.env.MCP_ADMIN_LOGIN_ID ?? '',
  adminPassword: process.env.MCP_ADMIN_PASSWORD ?? '',
  merchantInternalApiKey: process.env.MERCHANT_INTERNAL_API_KEY ?? '',
  timeoutMs: Number(process.env.REQUEST_TIMEOUT_MS ?? 10_000),
};

export function requireApiKey(): string {
  if (!config.erumpayApiKey) {
    throw new Error('ERUMPAY_API_KEY 환경변수가 설정되지 않았습니다. 결제 생성/조회/취소에 필요합니다.');
  }
  return config.erumpayApiKey;
}

export function requireMerchantInternalApiKey(): string {
  if (!config.merchantInternalApiKey) {
    throw new Error(
      'MERCHANT_INTERNAL_API_KEY 환경변수가 설정되지 않았습니다. ' +
        'merchant-service의 /internal/** 경로(API Key 검증 등) 호출에 필요합니다.',
    );
  }
  return config.merchantInternalApiKey;
}
