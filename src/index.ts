// [be] 나영은 260608 0318 | ErumPay MCP 서버 진입점. 결제/가맹점/헬스 도구를 등록하고 stdio 트랜스포트로 AI 클라이언트와 통신한다.
// stdio 방식은 Claude Desktop, Cursor, Codex CLI 등이 이 프로세스를 직접 실행하여 stdin/stdout으로 메시지를 주고받는다.
// 주의: MCP 프로토콜이 stdout을 점유하므로 로그는 반드시 stderr(console.error)로 출력해야 한다.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerPaymentTools } from './tools/paymentTools.js';
import { registerMerchantTools } from './tools/merchantTools.js';
import { registerHealthTools } from './tools/healthTools.js';
import { config } from './config.js';

// [be] 나영은 260608 0318 | MCP 서버 인스턴스 생성. name/version은 AI 클라이언트가 서버를 식별하는 데 사용된다.
const server = new McpServer({
  name: 'erumpay-mcp',
  version: '1.0.0',
});

// [be] 나영은 260608 0318 | 도구 등록. 각 도메인별 파일에서 registerTool을 호출하여 서버에 도구를 추가한다.
registerPaymentTools(server);
registerMerchantTools(server);
registerHealthTools(server);

async function main() {
  // [be] 나영은 260608 0318 | stdio 트랜스포트 연결. AI 클라이언트가 이 프로세스를 실행하면 여기서 대기한다.
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // [be] 나영은 260608 0318 | 시작 로그는 stderr로 출력. stdout은 MCP 프로토콜 메시지 전용이다.
  console.error('[erumpay-mcp] 서버 시작됨');
  console.error(`[erumpay-mcp] payment-service: ${config.paymentServiceUrl}`);
  console.error(`[erumpay-mcp] merchant-service: ${config.merchantServiceUrl}`);
  console.error(`[erumpay-mcp] API Key: ${config.erumpayApiKey ? `****${config.erumpayApiKey.slice(-4)}` : '미설정 (결제 도구 사용 불가)'}`);
}

main().catch((e) => {
  console.error('[erumpay-mcp] 시작 실패:', e);
  process.exit(1);
});
