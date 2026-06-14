# ErumPay MCP Server

이룸페이 내부 개발자/운영자가 **Claude Desktop, Cursor, Windsurf** 같은 AI 도구에서
이룸페이 서비스를 자연어로 조회하고 진단할 수 있는 MCP(Model Context Protocol) 서버입니다.

> **가맹점 개발자용 SDK**는 [`@erumpay/sdk`](../erumpay-sdk/README.md)를 참고하세요.  
> 이 MCP 서버는 **이룸페이 내부 팀 전용**입니다.

---

## 이게 뭔가요?

MCP 서버를 연결하면 AI에게 이렇게 질문할 수 있어요:

```
"이룸페이 결제·가맹점 서비스 상태 확인해줘"
"현재 등록된 가맹점 목록 첫 5개 보여줘"
"스타벅스 강남역점 정보 자세히 보여줘"
"201번 가맹점 상태 변경 이력 알려줘"
```

AI가 자동으로 적절한 도구를 호출하고 결과를 사람이 읽기 쉽게 요약해 줍니다.

---

## 제공 도구 목록

> **시연 환경 안내**: 본 README는 운영자 read-only 시연 흐름을 기준으로 정리되어 있습니다.
> 결제 생성/취소 도구는 본 시연 범위에 포함되지 않습니다.

### 가맹점 도구 (admin JWT 인증)

| 도구 | 설명 |
|---|---|
| `merchant_get` | merchantId로 가맹점 정보 조회 |
| `merchant_list` | 전체 가맹점 목록 페이징 조회 |
| `merchant_activate` | 가맹점 상태 변경 (ACTIVE / INACTIVE / SUSPENDED) |
| `merchant_validate_api_key` | API Key 유효성 및 가맹점 ACTIVE 여부 확인 |
| `merchant_rotate_api_key` | API Key 재발급 (기존 키 즉시 무효화) |
| `merchant_status_history` | 가맹점 상태 변경 이력 조회 |

### 헬스 체크

| 도구 | 설명 |
|---|---|
| `health_check` | payment-service, merchant-service 연결 상태 확인 |

### 금지 / 미구현 (보안)

아래는 의도적으로 구현하지 않았습니다:

- API Key 원문 반환 (validate는 되지만 원문 노출 안 됨)
- billing key 원문 조회
- 카드번호/CVC 조회
- 사용자 개인정보 덤프
- 운영 DB 직접 쓰기

---

## 빠른 시작

### 1. 필수 프로그램 확인

```bash
node --version   # v18 이상 필요
npm --version
```

### 2. 소스 받기 및 빌드

```bash
# 이미 erum-pay 레포가 있다면 폴더 이동
cd erumpay-mcp

# 패키지 설치
npm install

# 빌드 (TypeScript → JavaScript)
npm run build
```

빌드 성공 시 `dist/index.js` 파일이 생성됩니다.

### 3. 환경변수 설정

```bash
# .env.example을 복사해서 .env 만들기
cp .env.example .env
```

`.env` 파일을 열고 값을 채웁니다:

```env
PAYMENT_SERVICE_URL=http://localhost:8083
MERCHANT_SERVICE_URL=http://localhost:8094
PG_AUTH_SERVICE_URL=http://localhost:8091
MCP_ADMIN_LOGIN_ID=admin
MCP_ADMIN_PASSWORD=admin1234!
MERCHANT_INTERNAL_API_KEY=여기에_INTERNAL_API_KEY_입력
```

> 이 `.env`는 **터미널에서 직접 실행해 동작을 확인할 때** 사용합니다.
> Claude Desktop으로 MCP를 띄울 때는 아래 'Claude Desktop에 연결하기' 섹션의
> `claude_desktop_config.json`의 `env` 블록이 실제 인증 소스가 됩니다.

### 4. 동작 확인

```bash
# 직접 실행해서 에러 없는지 확인 (.env에 값을 채워뒀다면 그대로 사용)
PAYMENT_SERVICE_URL=http://localhost:8083 \
MERCHANT_SERVICE_URL=http://localhost:8094 \
PG_AUTH_SERVICE_URL=http://localhost:8091 \
MCP_ADMIN_LOGIN_ID=admin \
MCP_ADMIN_PASSWORD=admin1234! \
MERCHANT_INTERNAL_API_KEY=여기에_INTERNAL_API_KEY \
node dist/index.js
```

터미널에 서비스 URL 정상 출력 및 별다른 에러가 없으면 정상입니다.

`Ctrl+C`로 종료하세요. (실제 MCP 연결 전까지는 아무것도 출력 안 됨이 정상)

---

## Claude Desktop에 연결하기

Claude Desktop이 MCP 서버를 실행하는 방식입니다.

### 설정 파일 위치

| OS | 경로 |
|---|---|
| Windows (일반 설치) | `%APPDATA%\Claude\claude_desktop_config.json` |
| Windows (MS Store판) | `%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Roaming\Claude\claude_desktop_config.json` |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |

### 설정 파일 작성

파일을 열고 아래 내용을 추가합니다. (파일이 없으면 새로 만드세요)

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["C:\\erum-pay\\erumpay-mcp-server\\dist\\index.js"],
      "env": {
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094",
        "PG_AUTH_SERVICE_URL": "http://localhost:8091",
        "MCP_ADMIN_LOGIN_ID": "admin",
        "MCP_ADMIN_PASSWORD": "admin1234!",
        "MERCHANT_INTERNAL_API_KEY": "여기에_INTERNAL_API_KEY_입력"
      }
    }
  }
}
```

> **Windows 경로 주의**: 백슬래시(`\`)는 JSON에서 `\\`로 써야 합니다.

> **보안 주의 (로컬 개발/시연용)**
> - 이 설정 파일은 어드민 자격증명을 **평문**으로 보관합니다.
> - `claude_desktop_config.json`을 git에 커밋하거나 화면 공유에 노출하지 마세요.
> - 운영 환경에서는 어드민 계정을 파일에 직접 넣지 말고, OS 자격증명 저장소나 별도 secret manager 사용을 권장합니다.

macOS라면:

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["/Users/사용자명/erum-pay/erumpay-mcp-server/dist/index.js"],
      "env": {
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094",
        "PG_AUTH_SERVICE_URL": "http://localhost:8091",
        "MCP_ADMIN_LOGIN_ID": "admin",
        "MCP_ADMIN_PASSWORD": "admin1234!",
        "MERCHANT_INTERNAL_API_KEY": "여기에_INTERNAL_API_KEY_입력"
      }
    }
  }
}
```

### Claude Desktop 재시작

설정 파일을 저장한 뒤 **Claude Desktop을 완전히 종료하고 다시 실행**해야 적용됩니다.

연결 성공 시 Claude Desktop 채팅창 아래쪽에 🔧 아이콘이 생기고, 클릭하면 `erumpay` 도구 목록이 표시됩니다.

---

## Cursor에 연결하기

Cursor는 프로젝트별 MCP 설정을 지원합니다.

### 설정 파일 위치

프로젝트 루트에 `.cursor/mcp.json` 파일을 만듭니다.

```
erum-pay/
└── .cursor/
    └── mcp.json   ← 이 파일 만들기
```

### 설정 파일 작성

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["C:\\erum-pay\\erumpay-mcp-server\\dist\\index.js"],
      "env": {
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094",
        "PG_AUTH_SERVICE_URL": "http://localhost:8091",
        "MCP_ADMIN_LOGIN_ID": "admin",
        "MCP_ADMIN_PASSWORD": "admin1234!",
        "MERCHANT_INTERNAL_API_KEY": "여기에_INTERNAL_API_KEY_입력"
      }
    }
  }
}
```

Cursor를 재시작하거나 MCP 설정을 다시 로드하면 적용됩니다.

---

## OpenAI Codex CLI에 연결하기

Codex CLI는 `~/.codex/config.json` 파일로 MCP 서버를 설정합니다.

### 설정 파일 위치

| OS | 경로 |
|---|---|
| Windows | `%USERPROFILE%\.codex\config.json` |
| macOS / Linux | `~/.codex/config.json` |

### 설정 파일 작성

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["C:\\erum-pay\\erumpay-mcp-server\\dist\\index.js"],
      "env": {
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094",
        "PG_AUTH_SERVICE_URL": "http://localhost:8091",
        "MCP_ADMIN_LOGIN_ID": "admin",
        "MCP_ADMIN_PASSWORD": "admin1234!",
        "MERCHANT_INTERNAL_API_KEY": "여기에_INTERNAL_API_KEY_입력"
      }
    }
  }
}
```

macOS / Linux:

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["/Users/사용자명/erum-pay/erumpay-mcp-server/dist/index.js"],
      "env": {
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094",
        "PG_AUTH_SERVICE_URL": "http://localhost:8091",
        "MCP_ADMIN_LOGIN_ID": "admin",
        "MCP_ADMIN_PASSWORD": "admin1234!",
        "MERCHANT_INTERNAL_API_KEY": "여기에_INTERNAL_API_KEY_입력"
      }
    }
  }
}
```

설정 후 Codex CLI를 재시작하면 적용됩니다.

```bash
# 연결 확인
codex "ErumPay MCP 도구 목록 보여줘"
```

---

## 사용 예시

연결 후 AI에게 자연어로 요청하면 됩니다.

**① 서비스 상태 확인:**
```
이룸페이 결제·가맹점 서비스 상태 확인해줘
```

**② 가맹점 목록 조회:**
```
현재 등록된 가맹점 목록 첫 5개 보여줘
```

**③ 가맹점 상세 조회:**
```
스타벅스 강남역점 정보 자세히 보여줘
```

**④ 상태 변경 이력 조회:**
```
201번 가맹점 상태 변경 이력 알려줘
```

---

## 개발 중 변경사항 반영

소스를 수정한 경우:

```bash
# erumpay-mcp 폴더에서
npm run build
```

빌드 후 **Claude Desktop / Cursor를 재시작**해야 변경사항이 반영됩니다.

개발 중에는 watch 모드도 사용할 수 있습니다:

```bash
npm run dev
```

---

## 트러블슈팅

### "도구가 보이지 않아요"

1. `npm run build`로 `dist/index.js`가 생성됐는지 확인
2. 설정 파일의 경로가 올바른지 확인 (절대 경로 권장)
3. Claude Desktop / Cursor 완전 재시작

### "merchant 도구가 401 / 403을 반환해요"

1. `MCP_ADMIN_LOGIN_ID`, `MCP_ADMIN_PASSWORD`가 올바른지 확인 (개발 시드: `admin` / `admin1234!`)
2. `MERCHANT_INTERNAL_API_KEY` 값이 merchant-service의 `INTERNAL_API_KEY` 환경변수와 일치하는지 확인
3. `pg-auth-service`(기본 8091)가 실행 중인지 확인 (`health_check` 도구는 payment·merchant 두 서비스만 확인하므로 별도 점검 필요)

### "merchant 도구가 오류를 반환해요"

1. `MERCHANT_SERVICE_URL`이 올바른지 확인 (기본: `http://localhost:8094`)
2. merchant-service가 실행 중인지 확인 (`health_check` 도구 사용)

### "MCP 서버 로그를 보고 싶어요"

Claude Desktop → 설정 → Developer → MCP Logs에서 서버별 로그를 확인할 수 있습니다.

또는 터미널에서 직접 실행해 stderr 출력 확인:

```bash
MCP_ADMIN_LOGIN_ID=admin MCP_ADMIN_PASSWORD=admin1234! node dist/index.js 2>&1 | head -20
```

---

## 프로젝트 구조

```
erumpay-mcp/
├── src/
│   ├── index.ts              # MCP 서버 진입점
│   ├── config.ts             # 환경변수 설정
│   ├── api/
│   │   ├── paymentApi.ts     # payment-service HTTP 클라이언트
│   │   └── merchantApi.ts    # merchant-service HTTP 클라이언트
│   └── tools/
│       ├── paymentTools.ts   # 결제 관련 MCP 도구
│       ├── merchantTools.ts  # 가맹점 관련 MCP 도구
│       └── healthTools.ts    # 헬스 체크 MCP 도구
├── dist/                     # 빌드 결과물 (빌드 후 생성)
├── .env.example              # 환경변수 예시
├── package.json
└── tsconfig.json
```

---

## V2 예정 기능

- 운영 결제 취소 (승인 필요 플로우)
- API Key 교체 후 가맹점 알림 자동화
- 여러 서비스 동시 헬스 체크 (auth, card, notification 포함)
- 장애 진단 자동 리포트

---

## 라이선스

MIT
