// 빌드된 MCP 서버(dist/index.js)를 자식 프로세스로 띄우고
// stdio 위에서 JSON-RPC 핸드셰이크 + 도구 호출을 수행하는 최소 테스트 클라이언트.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const serverEntry = join(here, '..', '..', 'dist', 'index.js');

export async function startMcpClient(env = {}) {
  const child = spawn('node', [serverEntry], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, ...env },
  });

  let nextId = 1;
  const pending = new Map();
  let buf = '';

  child.stdout.on('data', (chunk) => {
    buf += chunk.toString();
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      if (!line.trim()) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id != null && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    }
  });
  // 서버 startup 로그는 stderr 로 나오므로 조용히 무시
  child.stderr.on('data', () => {});

  function send(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); reject(new Error(`timeout: ${method}`)); }
      }, 5000);
    });
  }

  function notify(method, params) {
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  await send('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'mcp-test-client', version: '1.0.0' },
  });
  notify('notifications/initialized');

  return {
    listTools: () => send('tools/list'),
    callTool: (name, args = {}) => send('tools/call', { name, arguments: args }),
    close: () => child.kill(),
  };
}

/** 도구 결과의 첫 text content 를 JSON 으로 파싱(파싱 실패 시 원문 반환). */
export function parseToolText(result) {
  const text = result?.content?.[0]?.text ?? '';
  try { return JSON.parse(text); } catch { return text; }
}
