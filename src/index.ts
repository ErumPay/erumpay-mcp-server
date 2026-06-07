import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerPaymentTools } from './tools/paymentTools.js';
import { registerMerchantTools } from './tools/merchantTools.js';
import { registerHealthTools } from './tools/healthTools.js';
import { config } from './config.js';

const server = new McpServer({
  name: 'erumpay-mcp',
  version: '1.0.0',
});

registerPaymentTools(server);
registerMerchantTools(server);
registerHealthTools(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // MCP는 stdout으로 통신하므로 로그는 반드시 stderr로 출력
  console.error('[erumpay-mcp] 서버 시작됨');
  console.error(`[erumpay-mcp] payment-service: ${config.paymentServiceUrl}`);
  console.error(`[erumpay-mcp] merchant-service: ${config.merchantServiceUrl}`);
  console.error(`[erumpay-mcp] API Key: ${config.erumpayApiKey ? `****${config.erumpayApiKey.slice(-4)}` : '미설정 (결제 도구 사용 불가)'}`);
}

main().catch((e) => {
  console.error('[erumpay-mcp] 시작 실패:', e);
  process.exit(1);
});
