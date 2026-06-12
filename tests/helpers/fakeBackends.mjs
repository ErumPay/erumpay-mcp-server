// 테스트용 가짜 payment-service / merchant-service.
// MCP api 레이어가 호출하는 엔드포인트만 최소 구현하여, 실제 백엔드 없이
// MCP 서버를 종단 간(end-to-end)으로 검증할 수 있게 합니다.
import { createServer } from 'node:http';

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

/**
 * payment-service 가짜 구현.
 * paymentId 9999 는 의도적으로 404 를 반환하여 에러 경로를 테스트합니다.
 */
export function startFakePaymentService() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;

    if (pathname === '/actuator/health') {
      return json(res, 200, { status: 'UP' });
    }

    const getMatch = pathname.match(/^\/api\/v1\/merchant\/payments\/(\d+)$/);
    if (getMatch && req.method === 'GET') {
      const id = Number(getMatch[1]);
      if (id === 9999) {
        return json(res, 404, { code: 'PAYMENT_NOT_FOUND', message: '결제를 찾을 수 없습니다.' });
      }
      return json(res, 200, {
        paymentId: id,
        orderNo: `ord_${id}`,
        orderName: '아메리카노 2잔',
        amount: 15000,
        channel: 'ONLINE',
        status: 'PAID',
        paidAt: '2026-06-11T10:00:00',
      });
    }

    if (pathname === '/api/v1/merchant/payments' && req.method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, {
        paymentId: 1234,
        orderNo: 'ord_1234',
        orderName: body.orderName,
        amount: body.amount,
        channel: body.channel,
        status: 'CREATED',
        redirectUrl: 'http://localhost:3090/checkout/pay_1234',
        qrToken: 'qr_test_token',
      });
    }

    const cancelMatch = pathname.match(/^\/api\/v1\/merchant\/payments\/(\d+)\/cancel$/);
    if (cancelMatch && req.method === 'POST') {
      return json(res, 200, {
        paymentId: Number(cancelMatch[1]),
        status: 'CANCELED',
        canceledAt: '2026-06-11T11:00:00',
      });
    }

    return json(res, 404, { code: 'NOT_FOUND', message: `no route ${req.method} ${pathname}` });
  });
  return listen(server);
}

/** merchant-service 가짜 구현. */
export function startFakeMerchantService() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;

    if (pathname === '/actuator/health') {
      return json(res, 200, { status: 'UP' });
    }

    const getMatch = pathname.match(/^\/api\/v1\/pg-admin\/merchants\/(\d+)$/);
    if (getMatch && req.method === 'GET') {
      return json(res, 200, {
        merchantId: Number(getMatch[1]),
        businessName: '이룸 커피',
        status: 'ACTIVE',
        apiKeyStatus: 'ACTIVE',
      });
    }

    if (pathname === '/api/v1/pg-admin/merchants' && req.method === 'GET') {
      return json(res, 200, {
        content: [
          { merchantId: 2, businessName: '이룸 베이커리', status: 'ACTIVE' },
          { merchantId: 1, businessName: '이룸 커피', status: 'ACTIVE' },
        ],
        page: Number(url.searchParams.get('page') ?? 0),
        size: Number(url.searchParams.get('size') ?? 20),
        totalElements: 2,
      });
    }

    if (pathname === '/internal/v1/merchants/api-key/validate' && req.method === 'POST') {
      const body = await readBody(req);
      return json(res, 200, {
        valid: body.apiKey === 'valid_key',
        merchantId: 1,
        merchantStatus: 'ACTIVE',
      });
    }

    return json(res, 404, { code: 'NOT_FOUND', message: `no route ${req.method} ${pathname}` });
  });
  return listen(server);
}

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}
