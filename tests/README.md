# ErumPay MCP 테스트

실제 백엔드 없이 MCP 서버를 종단 간(E2E)으로 검증합니다.

## 구조

- `helpers/fakeBackends.mjs` — payment-service / merchant-service 가짜 구현 (랜덤 포트)
- `helpers/mcpClient.mjs` — 빌드된 MCP 서버를 stdio 로 구동하는 JSON-RPC 테스트 클라이언트
- `mcp.e2e.test.mjs` — 도구 목록 / 결제 / 가맹점 / 헬스 / 에러 / 입력검증 시나리오

## 실행

```bash
npm test          # build 후 테스트
npm run test:only # 이미 빌드돼 있으면 테스트만
```

> Node 18+ 내장 test runner(`node --test`)만 사용하므로 추가 의존성이 없습니다.

## 커버하는 시나리오

| 테스트 | 검증 내용 |
|---|---|
| tools/list | 10개 도구 노출 + description 존재 |
| health_check | 두 서비스 UP → overall=UP |
| payment_get (정상) | API Key 있을 때 결제 조회 |
| payment_get (키 없음) | ERUMPAY_API_KEY 안내 에러 |
| payment_get (404) | 백엔드 에러를 isError 로 전달 |
| payment_create_test | redirectUrl 반환 |
| merchant_list | 페이지 목록 조회 |
| merchant_validate_api_key | 유효/무효 키 구분 |
| 입력 검증 | 음수 paymentId 거부 (zod) |
