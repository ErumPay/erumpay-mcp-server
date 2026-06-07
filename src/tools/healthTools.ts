// [be] 나영은 260608 0318 | 헬스 체크 MCP 도구 정의. payment-service, merchant-service 연결 상태를 한번에 확인한다.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { config } from '../config.js';
import * as paymentApi from '../api/paymentApi.js';
import * as merchantApi from '../api/merchantApi.js';

// [be] 나영은 260608 0318 | 단일 서비스 헬스 체크 헬퍼. 성공 시 UP, 실패 시 DOWN과 에러 메시지를 반환한다.
async function probe(label: string, fn: () => Promise<unknown>): Promise<{ service: string; status: 'UP' | 'DOWN'; detail?: unknown }> {
  try {
    const result = await fn();
    return { service: label, status: 'UP', detail: result };
  } catch (e) {
    return { service: label, status: 'DOWN', detail: e instanceof Error ? e.message : String(e) };
  }
}

// [be] 나영은 260608 0318 | McpServer에 헬스 체크 도구를 등록한다.
export function registerHealthTools(server: McpServer) {

  // [be] 나영은 260608 0318 | 전체 서비스 헬스 체크 도구. 모든 서비스가 UP이면 overall:UP, 하나라도 DOWN이면 DEGRADED를 반환한다.
  // 현재 설정된 서비스 URL과 API Key 구성 정보도 함께 출력하여 연결 문제 진단에 활용한다.
  server.registerTool(
    'health_check',
    {
      description: '이룸페이 MSA 서비스들의 헬스 상태를 확인합니다. payment-service, merchant-service 연결 여부를 점검합니다.',
    },
    async () => {
      const results = await Promise.all([
        probe('payment-service', paymentApi.checkPaymentServiceHealth),
        probe('merchant-service', merchantApi.checkMerchantServiceHealth),
      ]);

      const allUp = results.every((r) => r.status === 'UP');
      const summary = {
        overall: allUp ? 'UP' : 'DEGRADED',
        services: results,
        config: {
          paymentServiceUrl: config.paymentServiceUrl,
          merchantServiceUrl: config.merchantServiceUrl,
          apiKeyConfigured: Boolean(config.erumpayApiKey),
        },
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }],
        isError: !allUp,
      };
    },
  );
}
