import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as merchantApi from '../api/merchantApi.js';

function ok(data: unknown): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

function err(error: unknown): { content: [{ type: 'text'; text: string }]; isError: true } {
  const msg = error instanceof Error ? error.message : String(error);
  return { content: [{ type: 'text', text: `오류: ${msg}` }], isError: true };
}

export function registerMerchantTools(server: McpServer) {
  server.tool(
    'merchant_get',
    '가맹점 정보를 merchantId로 조회합니다. 상태, API Key 상태, 사업자 정보를 확인할 수 있습니다.',
    { merchantId: z.number().int().positive().describe('조회할 가맹점 ID') },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.getMerchant(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'merchant_list',
    '가맹점 목록을 페이지 단위로 조회합니다. 최신 가맹점 순으로 정렬됩니다.',
    {
      page: z.number().int().min(0).default(0).describe('페이지 번호 (0부터 시작)'),
      size: z.number().int().min(1).max(100).default(20).describe('페이지당 항목 수'),
    },
    async ({ page, size }) => {
      try {
        return ok(await merchantApi.listMerchants(page, size));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'merchant_activate',
    '가맹점 상태를 변경합니다. DRAFT → ACTIVE로 활성화하거나 SUSPENDED로 정지할 수 있습니다.',
    {
      merchantId: z.number().int().positive().describe('상태를 변경할 가맹점 ID'),
      status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).describe('변경할 상태'),
    },
    async ({ merchantId, status }) => {
      try {
        return ok(await merchantApi.activateMerchant(merchantId, status));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'merchant_validate_api_key',
    'API Key가 유효한지, 가맹점이 ACTIVE 상태인지 확인합니다. API Key 원문이 노출되지 않도록 마지막 4자리만 로그에 남기세요.',
    { apiKey: z.string().min(1).describe('검증할 API Key') },
    async ({ apiKey }) => {
      try {
        const result = await merchantApi.validateApiKey(apiKey);
        return ok(result);
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'merchant_rotate_api_key',
    'API Key를 새로 발급합니다. 기존 키는 즉시 무효화됩니다. 가맹점에 새 키를 전달해야 합니다.',
    { merchantId: z.number().int().positive().describe('API Key를 교체할 가맹점 ID') },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.rotateApiKey(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );

  server.tool(
    'merchant_status_history',
    '가맹점의 상태 변경 이력을 조회합니다. 언제 DRAFT → ACTIVE 등 상태가 바뀌었는지 확인할 수 있습니다.',
    { merchantId: z.number().int().positive().describe('이력을 조회할 가맹점 ID') },
    async ({ merchantId }) => {
      try {
        return ok(await merchantApi.getMerchantStatusHistory(merchantId));
      } catch (e) {
        return err(e);
      }
    },
  );
}
