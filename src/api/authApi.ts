import { config } from '../config.js';

interface AdminLoginResponse {
  access_token: string;
  refresh_token: string;
  role: string;
}

let cachedAccessToken: string | null = null;
let inflightLogin: Promise<string> | null = null;

async function loginAsAdmin(): Promise<string> {
  if (!config.adminLoginId || !config.adminPassword) {
    throw new Error(
      'MCP_ADMIN_LOGIN_ID / MCP_ADMIN_PASSWORD 환경변수가 설정되지 않았습니다. ' +
        '가맹점 도구 사용에 필요합니다.',
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const res = await fetch(`${config.pgAuthServiceUrl}/api/v1/auth/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        login_id: config.adminLoginId,
        password: config.adminPassword,
      }),
      signal: controller.signal,
    });

    const text = await res.text();
    const body = text
      ? (JSON.parse(text) as Partial<AdminLoginResponse> & { message?: string; code?: string })
      : null;

    if (!res.ok) {
      const msg = body?.message ?? res.statusText;
      const code = body?.code ?? 'UNKNOWN';
      throw new Error(`[admin-login ${res.status} ${code}] ${msg}`);
    }

    if (!body?.access_token) {
      throw new Error('admin 로그인 응답에 access_token이 없습니다.');
    }

    return body.access_token;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAdminAccessToken(): Promise<string> {
  if (cachedAccessToken) {
    return cachedAccessToken;
  }
  if (!inflightLogin) {
    inflightLogin = loginAsAdmin()
      .then((token) => {
        cachedAccessToken = token;
        return token;
      })
      .finally(() => {
        inflightLogin = null;
      });
  }
  return inflightLogin;
}

export function invalidateAdminAccessToken(): void {
  cachedAccessToken = null;
}
