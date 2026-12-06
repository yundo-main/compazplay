# compazplay — 통합 교육 포털 (SSO Learning Portal)

하나의 통합 인증 계정(Supabase Auth)으로 여러 교육 사이트와 실습 환경을 연결하는 포털 서비스입니다.

- **운영 도메인**: `https://www.compazplay.com` (`https://compazplay.com`)
- **주요 연결 사이트**: `Ping9 Edu` (`https://ping9.compazplay.com`), `리눅스 쉘 실습 랩` (`https://linux.compazplay.com`), `SW 공학 아카데미` (`https://sw.compazplay.com`)
- **기술 스택**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Supabase SSR (`@supabase/ssr`), Vercel

## 주요 기능

- **통합 로그인 (`/login`, `/signup`)**: 이메일/비밀번호 및 Google · GitHub OAuth 지원
- **포털 대시보드 (`/`)**: 회원 권한(`public` / `authenticated` / `restricted`)에 따라 접근 가능한 교육 사이트 카드 표시, 카테고리 필터 및 검색
- **접속 리다이렉트 허브 (`/go/[slug]`)**: RLS 권한 검증 후 접속 로그(`portal_access_logs`) 기록 및 대상 교육 사이트로 이동
- **관리자 콘솔 (`/admin`)**: 기존 `public.admins` (`public.is_admin()`) 권한으로 교육 사이트 등록, 활성/숨김 전환, 접속 로그 확인
- **서브도메인 SSO 대비**: `NEXT_PUBLIC_COOKIE_DOMAIN=.compazplay.com` 설정 시 `compazplay.com` 및 `*.compazplay.com` 접속에 한해 자동 쿠키 공유 (`localhost` / `*.vercel.app`에서는 자동 호스트 쿠키 유지)

## 로컬 실행

```bash
npm install
cp .env.example .env.local
# .env.local에 Supabase URL 및 Publishable/Anon 키 입력
npm run dev
```

*(Supabase 환경변수가 비어 있을 때는 초안 미리보기 모드로 동작합니다.)*

## 데이터베이스 마이그레이션 (비파괴 확장)

`supabase/migrations/001_portal_additive.sql`은 기존 테이블·데이터·RLS·RPC를 변경하지 않고 포털 전용 테이블(`portal_sites`, `portal_site_access`, `portal_access_logs`)과 RLS 정책만 추가합니다.

## 검증 명령

```bash
npm test
npm run typecheck
npm run build
```
