# ErumPay MCP Server

이룸페이 내부 개발자/운영자가 **Claude Desktop, Cursor, Windsurf** 같은 AI 도구에서
이룸페이 서비스를 자연어로 조회하고 진단할 수 있는 MCP(Model Context Protocol) 서버입니다.

> **가맹점 개발자용 SDK**는 [`@erumpay/sdk`](../erumpay-sdk/README.md)를 참고하세요.  
> 이 MCP 서버는 **이룸페이 내부 팀 전용**입니다.

---

## 이게 뭔가요?

MCP 서버를 연결하면 AI에게 이렇게 질문할 수 있어요:

```
"paymentId 123 결제 상태 확인해줘"
"merchantId 7번 가맹점 정보 보여줘"
"API Key가 만료됐는지 확인해줘"
"테스트 결제 하나 만들어줘"
"payment-service, merchant-service 둘 다 살아있어?"
```

AI가 자동으로 적절한 도구를 호출하고 결과를 사람이 읽기 쉽게 요약해 줍니다.

---

## 제공 도구 목록

### 결제 도구 (`ERUMPAY_API_KEY` 필요)

| 도구 | 설명 |
|---|---|
| `payment_get` | paymentId로 결제 상태/금액/주문명 조회 |
| `payment_create_test` | 테스트 결제 생성 → redirectUrl, qrToken 반환 |
| `payment_cancel` | 결제 취소 (PAID 상태만 가능) |

### 가맹점 도구 (API Key 불필요, 내부 admin API 사용)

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
ERUMPAY_API_KEY=여기에_가맹점_API_Key_입력
PAYMENT_SERVICE_URL=http://localhost:8083
MERCHANT_SERVICE_URL=http://localhost:8094
```

> `ERUMPAY_API_KEY`가 없어도 가맹점 조회·활성화·헬스체크는 동작합니다.  
> 결제 생성/조회/취소를 쓰려면 반드시 필요합니다.

### 4. 동작 확인

```bash
# 직접 실행해서 에러 없는지 확인
ERUMPAY_API_KEY=test_key PAYMENT_SERVICE_URL=http://localhost:8083 MERCHANT_SERVICE_URL=http://localhost:8094 node dist/index.js
```

터미널에 아래처럼 나오면 정상입니다:

```
[erumpay-mcp] 서버 시작됨
[erumpay-mcp] payment-service: http://localhost:8083
[erumpay-mcp] merchant-service: http://localhost:8094
[erumpay-mcp] API Key: ****6QU0
```

`Ctrl+C`로 종료하세요. (실제 MCP 연결 전까지는 아무것도 출력 안 됨이 정상)

---

## Claude Desktop에 연결하기

Claude Desktop이 MCP 서버를 실행하는 방식입니다.

### 설정 파일 위치

| OS | 경로 |
|---|---|
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |

### 설정 파일 작성

파일을 열고 아래 내용을 추가합니다. (파일이 없으면 새로 만드세요)

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["C:\\erum-pay\\erumpay-mcp\\dist\\index.js"],
      "env": {
        "ERUMPAY_API_KEY": "여기에_API_Key_입력",
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094"
      }
    }
  }
}
```

> **Windows 경로 주의**: 백슬래시(`\`)는 JSON에서 `\\`로 써야 합니다.

macOS/Linux라면:

```json
{
  "mcpServers": {
    "erumpay": {
      "command": "node",
      "args": ["/home/사용자명/erum-pay/erumpay-mcp/dist/index.js"],
      "env": {
        "ERUMPAY_API_KEY": "여기에_API_Key_입력",
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094"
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
      "args": ["C:\\erum-pay\\erumpay-mcp\\dist\\index.js"],
      "env": {
        "ERUMPAY_API_KEY": "여기에_API_Key_입력",
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094"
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
      "args": ["C:\\erum-pay\\erumpay-mcp\\dist\\index.js"],
      "env": {
        "ERUMPAY_API_KEY": "여기에_API_Key_입력",
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094"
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
      "args": ["/home/사용자명/erum-pay/erumpay-mcp/dist/index.js"],
      "env": {
        "ERUMPAY_API_KEY": "여기에_API_Key_입력",
        "PAYMENT_SERVICE_URL": "http://localhost:8083",
        "MERCHANT_SERVICE_URL": "http://localhost:8094"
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

**결제 확인:**
```
paymentId 1004 결제 왜 실패했는지 봐줘
```

**가맹점 활성화:**
```
merchantId 12번 가맹점 ACTIVE로 바꿔줘
```

**API Key 검증:**
```
이 API Key 유효한지 확인해줘: w0X41gykQ1E-...
```

**테스트 결제:**
```
10000원짜리 테스트 결제 하나 만들어줘
```

**헬스 체크:**
```
payment-service랑 merchant-service 살아있어?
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

### "결제 도구가 오류를 반환해요"

1. `ERUMPAY_API_KEY`가 설정됐는지 확인
2. 해당 API Key의 가맹점이 ACTIVE 상태인지 확인 (`merchant_validate_api_key` 도구 사용)
3. `health_check` 도구로 서비스가 살아있는지 확인

### "merchant 도구가 오류를 반환해요"

1. `MERCHANT_SERVICE_URL`이 올바른지 확인 (기본: `http://localhost:8094`)
2. merchant-service가 실행 중인지 확인 (`health_check` 도구 사용)

### "MCP 서버 로그를 보고 싶어요"

Claude Desktop → 설정 → Developer → MCP Logs에서 서버별 로그를 확인할 수 있습니다.

또는 터미널에서 직접 실행해 stderr 출력 확인:

```bash
ERUMPAY_API_KEY=test node dist/index.js 2>&1 | head -20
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
