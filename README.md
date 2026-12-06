# compazplay Monorepo

통합 교육 포털(`www.compazplay.com`)과 모든 서브도메인 교육 앱(`ping9.compazplay.com`, `linux.compazplay.com`, `sw.compazplay.com`)을 하나의 `pnpm + Turborepo` 모노레포에서 통합 관리하고, Vercel 프로젝트별로 독립 배포하는 저장소입니다.

## 폴더 구조

```text
compazplay/
├── apps/
│   ├── portal/              # Next.js 15       → www.compazplay.com
│   ├── linux/               # Vite 6 + React   → linux.compazplay.com
│   ├── sw/                  # 정적 HTML        → sw.compazplay.com
│   ├── data/                # 정적 HTML        → data.compazplay.com
│   └── ping9/               # PING9 Edu 워크스페이스
│       ├── packages/        # @ping9/{shared,engine,editor}
│       └── edu/
│           ├── core/        # @ping9/edu-core
│           └── app/         # Vite 8 + React   → ping9.compazplay.com
├── packages/
│   ├── registry/            # 4개 사이트 도메인·URL 단일 원본 (@compazplay/registry)
│   └── sso/                 # .compazplay.com 공용 쿠키·로그인 헬퍼 (@compazplay/sso)
└── supabase/
    └── migrations/          # 공유 Supabase(sqyamqlvrhignebhtazb) 마이그레이션 SQL
```

## 로컬 실행 & 전체 검증

```bash
pnpm install
pnpm dev:portal          # 포털 로컬 실행 (Next.js)
pnpm dev:linux           # 리눅스 랩 로컬 실행 (Vite)
pnpm dev:ping9           # Ping9 Edu 로컬 실행 (Vite)
pnpm lint                # 린트 검사
pnpm typecheck           # 전체 워크스페이스 타입 체크
pnpm test                # 전체 단위 테스트
pnpm build               # 4개 앱 전체 프로덕션 빌드
```

## Vercel 프로젝트별 연결 설정

동일한 GitHub 저장소(`yundo-main/compazplay`)를 4개 Vercel 프로젝트에 연결하고, 아래 `Root Directory`만 각각 지정합니다:

| Vercel 프로젝트 | Root Directory | Outside Root Files | Ignored Build Step | 도메인 |
| :--- | :--- | :---: | :--- | :--- |
| `compazplay-portal` | `apps/portal` | ON | `npx turbo-ignore` | `www.compazplay.com` |
| `compazplay-ping9` | `apps/ping9/edu/app` | ON | `npx turbo-ignore` | `ping9.compazplay.com` |
| `compazplay-linux` | `apps/linux` | ON | `npx turbo-ignore` | `linux.compazplay.com` |
| `compazplay-sw` | `apps/sw` | ON | `npx turbo-ignore` | `sw.compazplay.com` |
| `compazplay-data` | `apps/data` | ON | `npx turbo-ignore` | `data.compazplay.com` |
