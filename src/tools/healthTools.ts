import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { config } from '../config.js';
import * as paymentApi from '../api/paymentApi.js';
import * as merchantApi from '../api/merchantApi.js';

async function probe(label: string, fn: () => Promise<unknown>): Promise<{ service: string; status: 'UP' | 'DOWN'; detail?: unknown }> {
  try {
    const result = await fn();
    return { service: label, status: 'UP', detail: result };
  } catch (e) {
    return { service: label, status: 'DOWN', detail: e instanceof Error ? e.message : String(e) };
  }
}

export function registerHealthTools(server: McpServer) {
  server.tool(
    'health_check',
    '이룸페이 MSA 서비스들의 헬스 상태를 확인합니다. payment-service, merchant-service 연결 여부를 점검합니다.',
    {},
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
