---
name: compazplay-architecture
description: >-
  Use this skill when designing, modifying, or extending the compazplay learning
  portal architecture, adding new education sites, changing routes, or reviewing
  how compazplay.com connects to subdomain apps like ping9.compazplay.com.
---

# compazplay 통합 교육 포털 아키텍처

## 1. 시스템 개요

`compazplay`는 여러 교육 사이트를 **단일 Supabase 회원 DB·통합 인증**으로 연결하는 멀티사이트 교육 포털(SSO Learning Portal)입니다.

- **메인 포털**: `https://compazplay.com` (Vercel 프로젝트: `compazplay-portal`)
- **대표 연결 사이트**: `Ping9 Edu` (`https://ping9.compazplay.com/`)
- **확장 교육 사이트**: `https://<course>.compazplay.com` (또는 외부 Notion / GitHub Pages 링크)
- **스택**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, `@supabase/ssr`, Zod

## 2. 라우트 및 핵심 모듈 맵

| 경로 / 파일 | 역할 |
| :--- | :--- |
| `src/middleware.ts` | 매 요청 세션 갱신, 미인증 요청 `/login?next=...` 리다이렉트, 호스트별 SSO 쿠키 적용 |
| `src/app/page.tsx` (`force-dynamic`) | RLS 기반 접근 가능 `portal_sites` 조회 후 `PortalDashboard` 렌더링 |
| `src/app/login/page.tsx`, `src/app/signup/page.tsx` | 통합 로그인·회원가입 (이메일 + Google · GitHub OAuth) |
| `src/app/auth/callback/route.ts` | PKCE 코드 교환 + Open Redirect 검증(`sanitizeRedirectPath`) |
| `src/app/auth/signout/route.ts` | 로그아웃 및 쿠키 정리 |
| `src/app/go/[slug]/route.ts` | RLS 재검증 → `portal_access_logs` 기록 → `isSafeExternalUrl` 검증 후 302 이동 |
| `src/app/admin/page.tsx` (`force-dynamic`) | 기존 `public.is_admin()` 검증 후 사이트 CRUD, 숨김/활성 토글, 접속 로그 조회 |
| `src/lib/validators.ts` | `siteInputSchema`, `sanitizeRedirectPath`, `isSafeExternalUrl`, `resolveMetadataBase` |

## 3. 새 교육 사이트 추가 절차

1. **관리자 콘솔(`/admin`)** 또는 비파괴 SQL `INSERT INTO public.portal_sites`로 사이트를 등록합니다.
2. `slug`는 영문 소문자·숫자·하이픈만 사용합니다 (`/go/<slug>` 경로가 자동 활성화됨).
3. `visibility` 정책을 선택합니다:
   - `public`: 비로그인 포함 전체 공개
   - `authenticated`: 로그인한 모든 회원에게 노출
   - `restricted`: `portal_site_access`에 `user_id` 또는 기존 `classes.id`가 매핑된 회원/강사만 노출
4. `auth_mode`를 선택합니다:
   - `supabase_sso`: 동일 Supabase + `*.compazplay.com` 쿠키 공유 앱
   - `link`: 외부 사이트 (Notion, GitHub Pages 등)
5. 준비 중인 사이트는 `is_active = false`로 숨겨 두고 오픈 시 `/admin`에서 활성화합니다.

## 4. 불변 안전 규칙

- `ref/` 디렉터리는 과거 보관 자료이므로 `tsconfig.json` `exclude` 및 `.gitignore` 격리를 유지합니다.
- 사용자별 권한이 반영되는 서버 페이지(`/`, `/admin`)는 항상 `export const dynamic = "force-dynamic"`을 유지합니다.
- 아키텍처 변경 시 `docs/compazplay-architecture.svg`와 `docs/DEVELOPMENT_LOG.md`를 함께 갱신합니다.
