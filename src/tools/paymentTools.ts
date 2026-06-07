import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as paymentApi from '../api/paymentApi.js';

function ok(data: unknown): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

function err(error: unknown): { content: [{ type: 'text'; text: string }]; isError: true } {
  const msg = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text', text: `오류: ${msg}` }], isError: true };
}

export function registerPaymentTools(server: McpServer) {
  server.tool(
    'payment_get',
    '결제 정보를 paymentId로 조회합니다. 결제 상태, 금액, 주문명, 결제 시각 등을 확인할 수 있습니다.',
    { paymentId: z.number().int().positive().describe('조회할 결제 ID') },
    async ({ paymentId }) => {
      try {
        return ok(await paymentApi.getPayment(paymentId));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'payment_create_test',
    '테스트 결제를 생성합니다. redirectUrl과 qrToken을 반환합니다. ERUMPAY_API_KEY가 필요합니다.',
    {
      amount: z.number().int().positive().describe('결제 금액 (원 단위)'),
      orderName: z.string().min(1).describe('주문 이름 (예: 아메리카노 2잔)'),
      channel: z.enum(['ONLINE', 'OFFLINE']).describe('결제 채널'),
      idempotencyKey: z.string().optional().describe('멱등키 (미입력 시 자동 생성)'),
    },
    async ({ amount, orderName, channel, idempotencyKey }) => {
      try {
        const key = idempotencyKey ?? `mcp-test-${Date.now()}`;
        return ok(await paymentApi.createTestPayment({ amount, orderName, channel, idempotencyKey: key }));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'payment_cancel',
    '결제를 취소합니다. PAID 상태인 결제만 취소 가능합니다. ERUMPAY_API_KEY가 필요합니다.',
    {
      paymentId: z.number().int().positive().describe('취소할 결제 ID'),
      idempotencyKey: z.string().optional().describe('취소 멱등키 (미입력 시 자동 생성)'),
    },
    async ({ paymentId, idempotencyKey }) => {
      try {
        const key = idempotencyKey ?? `mcp-cancel-${paymentId}-${Date.now()}`;
        return ok(await paymentApi.cancelPayment(paymentId, key));
      } catch (e) {
        return err(e);
      }
    },
  );
}
