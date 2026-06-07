// [be] 나영은 260608 0318 | 가맹점 관련 MCP 도구 정의. 가맹점 조회/상태변경/API Key 관리 도구들이다.
// pg-admin 내부 API를 직접 호출하므로 ERUMPAY_API_KEY 없이 동작한다.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as merchantApi from '../api/merchantApi.js';

// [be] 나영은 260608 0318 | 도구 성공 응답 포맷.
function ok(data: unknown): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

// [be] 나영은 260608 0318 | 도구 에러 응답 포맷. isError:true를 설정해야 AI가 오류 상황임을 인지한다.
function err(error: unknown): { content: [{ type: 'text'; text: string }]; isError: true } {
  const msg = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text', text: `오류: ${msg}` }], isError: true };
}

// [be] 나영은 260608 0318 | McpServer에 가맹점 도구 6종을 등록한다. server.tool()은 deprecated이므로 registerTool()을 사용한다.
export function registerMerchantTools(server: McpServer) {

  // [be] 나영은 260608 0318 | 가맹점 단건 조회 도구. 상태/API Key 상태/사업자 정보를 한번에 확인할 수 있다.
  server.registerTool(
    'merchant_get',
    {
      description: '가맹점 정보를 merchantId로 조회합니다. 상태, API Key 상태, 사업자 정보를 확인할 수 있습니다.',
      inputSchema: {
        merchantId: z.number().int().positive().describe('조회할 가맹점 ID'),
      },
    },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.getMerchant(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | 가맹점 목록 조회 도구. 최신 가맹점 순(DESC) 페이징 조회.
  server.registerTool(
    'merchant_list',
    {
      description: '가맹점 목록을 페이지 단위로 조회합니다. 최신 가맹점 순으로 정렬됩니다.',
      inputSchema: {
        page: z.number().int().min(0).default(0).describe('페이지 번호 (0부터 시작)'),
        size: z.number().int().min(1).max(100).default(20).describe('페이지당 항목 수'),
      },
    },
    async ({ page, size }) => {
      try {
        return ok(await merchantApi.listMerchants(page, size));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | 가맹점 상태 변경 도구.
  // 신규 가맹점은 DRAFT로 생성되므로 API Key 사용 전 반드시 ACTIVE로 변경해야 한다.
  server.registerTool(
    'merchant_activate',
    {
      description: '가맹점 상태를 변경합니다. DRAFT → ACTIVE로 활성화하거나 SUSPENDED로 정지할 수 있습니다.',
      inputSchema: {
        merchantId: z.number().int().positive().describe('상태를 변경할 가맹점 ID'),
        status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).describe('변경할 상태'),
      },
    },
    async ({ merchantId, status }) => {
      try {
        return ok(await merchantApi.activateMerchant(merchantId, status));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | API Key 유효성 검증 도구. 가맹점 상태(ACTIVE)와 API Key 상태(ACTIVE)를 모두 확인한다.
  // API Key 원문은 저장하거나 로그에 남기지 말 것. 검증 결과(valid/invalid)만 사용한다.
  server.registerTool(
    'merchant_validate_api_key',
    {
      description: 'API Key가 유효한지, 가맹점이 ACTIVE 상태인지 확인합니다. API Key 원문이 노출되지 않도록 마지막 4자리만 로그에 남기세요.',
      inputSchema: {
        apiKey: z.string().min(1).describe('검증할 API Key'),
      },
    },
    async ({ apiKey }) => {
      try {
        return ok(await merchantApi.validateApiKey(apiKey));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | API Key 재발급 도구. 호출 즉시 기존 키가 무효화되므로 가맹점에 새 키를 전달해야 한다.
  server.registerTool(
    'merchant_rotate_api_key',
    {
      description: 'API Key를 새로 발급합니다. 기존 키는 즉시 무효화됩니다. 가맹점에 새 키를 전달해야 합니다.',
      inputSchema: {
        merchantId: z.number().int().positive().describe('API Key를 교체할 가맹점 ID'),
      },
    },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.rotateApiKey(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );

  // [be] 나영은 260608 0318 | 가맹점 상태 변경 이력 조회 도구. DRAFT→ACTIVE 등 언제 상태가 바뀌었는지 추적할 때 사용한다.
  server.registerTool(
    'merchant_status_history',
    {
      description: '가맹점의 상태 변경 이력을 조회합니다. 언제 DRAFT → ACTIVE 등 상태가 바뀌었는지 확인할 수 있습니다.',
      inputSchema: {
        merchantId: z.number().int().positive().describe('이력을 조회할 가맹점 ID'),
      },
    },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.getMerchantStatusHistory(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );
}
