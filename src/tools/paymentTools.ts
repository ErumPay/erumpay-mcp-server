// [be] 나영은 260608 0318 | 결제 관련 MCP 도구 정의. AI가 결제를 조회/생성/취소할 때 호출되는 도구들이다.
// 모든 도구는 ERUMPAY_API_KEY(테스트용 가맹점 API Key)가 필요하다.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as paymentApi from '../api/paymentApi.js';

// [be] 나영은 260608 0318 | 도구 성공 응답 포맷. MCP는 content 배열 안에 text 타입으로 결과를 반환해야 한다.
function ok(data: unknown): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

// [be] 나영은 260608 0318 | 도구 에러 응답 포맷. isError:true를 설정해야 AI가 오류 상황임을 인지한다.
function err(error: unknown): { content: [{ type: 'text'; text: string }]; isError: true } {
  const msg = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text', text: `오류: ${msg}` }], isError: true };
}

// [be] 나영은 260608 0318 | McpServer에 결제 도구 3종을 등록한다. server.tool()은 deprecated이므로 registerTool()을 사용한다.
export function registerPaymentTools(server: McpServer) {

  // [be] 나영은 260608 0318 | 결제 단건 조회 도구. paymentId로 결제 상태/금액/주문명 등을 확인한다.
  server.registerTool(
    'payment_get',
    {
      description: '결제 정보를 paymentId로 조회합니다. 결제 상태, 금액, 주문명, 결제 시각 등을 확인할 수 있습니다.',
      inputSchema: {
        paymentId: z.number().int().positive().describe('조회할 결제 ID'),
      },
    },
    async ({ paymentId }) => {
      try {
        return ok(await paymentApi.getPayment(paymentId));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | 테스트 결제 생성 도구. redirectUrl과 qrToken을 반환하므로 QR 스캔 플로우 테스트에 활용한다.
  // idempotencyKey 미입력 시 타임스탬프 기반으로 자동 생성되어 중복 생성을 방지한다.
  server.registerTool(
    'payment_create_test',
    {
      description: '테스트 결제를 생성합니다. redirectUrl과 qrToken을 반환합니다. ERUMPAY_API_KEY가 필요합니다.',
      inputSchema: {
        amount: z.number().int().positive().describe('결제 금액 (원 단위)'),
        orderName: z.string().min(1).describe('주문 이름 (예: 아메리카노 2잔)'),
        channel: z.enum(['ONLINE', 'OFFLINE']).describe('결제 채널'),
        idempotencyKey: z.string().optional().describe('멱등키 (미입력 시 자동 생성)'),
      },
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

  // [be] 나영은 260608 0318 | 결제 취소 도구. PAID 상태인 결제만 취소 가능하다.
  // idempotencyKey 미입력 시 paymentId + 타임스탬프 조합으로 자동 생성된다.
  server.registerTool(
    'payment_cancel',
    {
      description: '결제를 취소합니다. PAID 상태인 결제만 취소 가능합니다. ERUMPAY_API_KEY가 필요합니다.',
      inputSchema: {
        paymentId: z.number().int().positive().describe('취소할 결제 ID'),
        idempotencyKey: z.string().optional().describe('취소 멱등키 (미입력 시 자동 생성)'),
      },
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
