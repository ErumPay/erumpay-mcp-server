// ErumPay MCP 서버 종단 간(E2E) 통합 테스트.
//
// 실제 백엔드 대신 가짜 payment-service / merchant-service 를 띄우고,
// 빌드된 MCP 서버(dist/index.js)를 stdio 로 구동하여 도구 호출을 검증합니다.
//
// 실행: npm run build && npm test
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakePaymentService, startFakeMerchantService } from './helpers/fakeBackends.mjs';
import { startMcpClient, parseToolText } from './helpers/mcpClient.mjs';

let payment;
let merchant;

before(async () => {
  payment = await startFakePaymentService();
  merchant = await startFakeMerchantService();
});

after(async () => {
  await payment?.close();
  await merchant?.close();
});

function envForMcp(extra = {}) {
  return {
    PAYMENT_SERVICE_URL: payment.url,
    MERCHANT_SERVICE_URL: merchant.url,
    REQUEST_TIMEOUT_MS: '3000',
    ...extra,
  };
}

test('tools/list 는 10개 도구를 노출한다', async () => {
  const client = await startMcpClient(envForMcp());
  try {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    assert.equal(names.length, 10);
    assert.deepEqual(names, [
      'health_check',
      'merchant_activate',
      'merchant_get',
      'merchant_list',
      'merchant_rotate_api_key',
      'merchant_status_history',
      'merchant_validate_api_key',
      'payment_cancel',
      'payment_create_test',
      'payment_get',
    ]);
    // 모든 도구는 description 을 가져야 한다(AI 가 도구를 고르는 근거)
    for (const t of tools) assert.ok(t.description && t.description.length > 0, `${t.name} 설명 누락`);
  } finally {
    client.close();
  }
});

test('health_check: 두 서비스가 살아있으면 overall=UP', async () => {
  const client = await startMcpClient(envForMcp());
  try {
    const res = await client.callTool('health_check');
    const body = parseToolText(res);
    assert.equal(body.overall, 'UP');
    assert.ok(!res.isError); // 정상이면 isError 는 falsy (코드상 false)
    assert.equal(body.services.find((s) => s.service === 'payment-service').status, 'UP');
    assert.equal(body.services.find((s) => s.service === 'merchant-service').status, 'UP');
  } finally {
    client.close();
  }
});

test('payment_get: API Key 가 있으면 결제를 조회한다', async () => {
  const client = await startMcpClient(envForMcp({ ERUMPAY_API_KEY: 'test_api_key' }));
  try {
    const res = await client.callTool('payment_get', { paymentId: 1 });
    const body = parseToolText(res);
    assert.equal(body.paymentId, 1);
    assert.equal(body.status, 'PAID');
    assert.equal(body.amount, 15000);
  } finally {
    client.close();
  }
});

test('payment_get: API Key 미설정 시 친절한 에러를 반환한다', async () => {
  const client = await startMcpClient(envForMcp()); // ERUMPAY_API_KEY 없음
  try {
    const res = await client.callTool('payment_get', { paymentId: 1 });
    assert.equal(res.isError, true);
    assert.match(parseToolText(res), /ERUMPAY_API_KEY/);
  } finally {
    client.close();
  }
});

test('payment_get: 백엔드 404 를 isError 로 전달한다', async () => {
  const client = await startMcpClient(envForMcp({ ERUMPAY_API_KEY: 'test_api_key' }));
  try {
    const res = await client.callTool('payment_get', { paymentId: 9999 });
    assert.equal(res.isError, true);
    assert.match(parseToolText(res), /PAYMENT_NOT_FOUND/);
  } finally {
    client.close();
  }
});

test('payment_create_test: 테스트 결제를 생성하고 redirectUrl 을 반환한다', async () => {
  const client = await startMcpClient(envForMcp({ ERUMPAY_API_KEY: 'test_api_key' }));
  try {
    const res = await client.callTool('payment_create_test', {
      amount: 15000,
      orderName: '아메리카노 2잔',
      channel: 'ONLINE',
    });
    const body = parseToolText(res);
    assert.equal(body.status, 'CREATED');
    assert.ok(body.redirectUrl.startsWith('http'));
    assert.equal(body.amount, 15000);
  } finally {
    client.close();
  }
});

test('merchant_list: 가맹점 목록을 페이지로 조회한다 (API Key 불필요)', async () => {
  const client = await startMcpClient(envForMcp());
  try {
    const res = await client.callTool('merchant_list', { page: 0, size: 20 });
    const body = parseToolText(res);
    assert.equal(body.totalElements, 2);
    assert.equal(body.content.length, 2);
  } finally {
    client.close();
  }
});

test('merchant_validate_api_key: 유효/무효 키를 구분한다', async () => {
  const client = await startMcpClient(envForMcp());
  try {
    const okRes = parseToolText(await client.callTool('merchant_validate_api_key', { apiKey: 'valid_key' }));
    assert.equal(okRes.valid, true);
    const badRes = parseToolText(await client.callTool('merchant_validate_api_key', { apiKey: 'wrong_key' }));
    assert.equal(badRes.valid, false);
  } finally {
    client.close();
  }
});

test('입력 검증: payment_get 에 음수 paymentId 는 거부된다 (zod 스키마)', async () => {
  const client = await startMcpClient(envForMcp({ ERUMPAY_API_KEY: 'test_api_key' }));
  try {
    const res = await client.callTool('payment_get', { paymentId: -5 });
    assert.equal(res.isError, true); // zod validation 실패
  } finally {
    client.close();
  }
});
