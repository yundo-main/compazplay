---
name: compazplay-sso-auth
description: >-
  Use this skill when working on authentication, OAuth providers (Google/GitHub),
  session cookies, middleware redirects, or configuring bidirectional SSO between
  compazplay.com and subdomain education sites such as ping9.compazplay.com.
---

# compazplay 통합 인증 & 양방향 SSO 규약

## 1. 인증 원칙

- **단일 회원 DB**: 모든 `compazplay` 교육 사이트는 동일한 Supabase 프로젝트(`sqyamqlvrhignebhtazb`)의 `auth.users`를 사용합니다.
- **지원 로그인 방식**: 이메일/비밀번호 + **Google**, **GitHub** OAuth만 지원합니다. *(Kakao는 사용하지 않음.)*
- **환경변수 호환 (`src/lib/supabase/env.ts`)**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` 3가지 키 이름을 모두 자동 인식합니다.

## 2. 서브도메인 양방향 SSO 규칙 (`*.compazplay.com`)

- `*.vercel.app`은 브라우저 Public Suffix List(PSL) 제약으로 쿠키 공유가 불가합니다.
- 실제 양방향 자동 로그인은 반드시 `compazplay.com`과 `*.compazplay.com` 서브도메인(예: `ping9.compazplay.com`)에서 공용 쿠키 `domain=.compazplay.com`으로 동작시킵니다.
- **호스트 검증 필수 (`src/lib/supabase/cookie-options.ts`)**:
  - `resolveCookieDomainForHost(hostname)`을 통해 현재 호스트가 `compazplay.com` 또는 `*.compazplay.com`일 때만 `domain: ".compazplay.com"`을 부여합니다.
  - `localhost` 및 `*.vercel.app` 프리뷰 호스트에서는 `domain` 속성을 생략해 브라우저 쿠키 거부를 방지합니다.

## 3. OAuth 콜백 및 Open Redirect 방어

- 클라이언트(`src/components/auth-form.tsx`)에서 OAuth/이메일 인증 `redirectTo`는 항상 `window.location.origin`을 기준으로 생성합니다 (`${window.location.origin}/auth/callback?next=...`).
- `/auth/callback`에서는 반드시 `sanitizeRedirectPath(next, "/")`로 내부 상대 경로만 허용합니다.
- Supabase Dashboard (`Authentication → URL Configuration → Redirect URLs`)에 아래 패턴을 유지합니다:
  - `http://localhost:3000/**`
  - `https://compazplay-portal.vercel.app/auth/callback`
  - `https://compazplay.com/**`
  - `https://*.compazplay.com/**`

## 4. 하위 교육 사이트 SSO 연동 가이드

- **Next.js (`@supabase/ssr`) 하위 앱**: `src/lib/supabase/cookie-options.ts`, `client.ts`, `server.ts`, `middleware.ts` 패턴을 그대로 적용하고 `NEXT_PUBLIC_COOKIE_DOMAIN=.compazplay.com`을 설정합니다.
- **Vite / 정적 SPA (`@supabase/supabase-js`) 하위 앱 (예: `ping9-edu`)**: 기본 `localStorage` 대신 `.compazplay.com` 쿠키 스토리지 어댑터를 사용합니다. 상세 구현은 [vite-sso-adapter.md](./references/vite-sso-adapter.md)를 참조하세요.

## 5. 검증 체크리스트

1. `npm test`로 `sanitizeRedirectPath`, `parseOAuthProviders`, `resolveCookieDomainForHost` 테스트 통과 확인
2. 미로그인 상태에서 `/` 접근 시 `/login?next=%2F`로 리다이렉트되는지 확인
3. `localhost`, `*.vercel.app`, `compazplay.com` 각각에서 세션 쿠키가 정상 유지되는지 확인
