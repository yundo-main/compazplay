# compazplay Monorepo

통합 교육 포털(`www.compazplay.com`)과 서브도메인 교육 앱(`linux.compazplay.com`, `sw.compazplay.com` 등)을 하나의 `pnpm + Turborepo` 모노레포에서 관리하고, Vercel 프로젝트별로 독립 배포하는 저장소입니다.

*(대형 독립 시뮬레이터 엔진인 `compazplay-ping9`는 별도 저장소로 유지하며 `.compazplay.com` 공용 쿠키 규약을 공유합니다.)*

## 폴더 구조

```text
compazplay/
├── apps/
│   ├── portal/          # Next.js 15  → www.compazplay.com
│   ├── linux/           # Vite+React  → linux.compazplay.com
│   └── sw/              # 정적 HTML   → sw.compazplay.com
├── packages/
│   ├── registry/        # 도메인·사이트 URL 단일 원본 (@compazplay/registry)
│   └── sso/             # .compazplay.com 공용 쿠키·로그인 헬퍼 (@compazplay/sso)
└── supabase/
    └── migrations/      # 공유 Supabase(sqyamqlvrhignebhtazb) 마이그레이션 SQL
```

## 로컬 실행 & 전체 검증

```bash
pnpm install
pnpm dev:portal          # 포털 로컬 실행 (Next.js)
pnpm dev:linux           # 리눅스 랩 로컬 실행 (Vite)
pnpm typecheck           # 전체 워크스페이스 타입 체크
pnpm test                # 전체 단위 테스트
pnpm build               # 전체 앱 프로덕션 빌드
```

## Vercel 프로젝트별 연결 설정

동일한 GitHub 저장소(`yundo-main/compazplay`)를 각 Vercel 프로젝트에 연결하고, 아래 `Root Directory`만 지정합니다:

| Vercel 프로젝트 | Root Directory | Outside Root Files | Ignored Build Step | 도메인 |
| :--- | :--- | :---: | :--- | :--- |
| `compazplay-portal` | `apps/portal` | ON | `npx turbo-ignore` | `www.compazplay.com` |
| `compazplay-linux` | `apps/linux` | ON | `npx turbo-ignore` | `linux.compazplay.com` |
| `compazplay-sw` | `apps/sw` | ON | `npx turbo-ignore` | `sw.compazplay.com` |
