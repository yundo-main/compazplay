---
name: compazplay-deploy-ops
description: >-
  Use this skill when committing, pushing to GitHub, troubleshooting Vercel
  deployments, updating environment variables, or uploading project development
  documentation to Notion for compazplay.
---

# compazplay Git · Vercel 배포 · Notion 문서 운영 루틴

## 1. GitHub 저장소 규약

- **원격 저장소**: `https://github.com/yundo-main/compazplay-portal.git` (`main`)
- **해시 알고리즘**: 반드시 **`SHA-1`** 유지 *(Vercel 빌드 클론 엔진이 Git `SHA-256` 미지원)*.
- **로컬 Git 작성자** (Vercel Hobby 플랜 Private 리포 배포 통과 필수 조건):
  - `git config user.name "yundo-main"`
  - `git config user.email "cloud4u.ai@gmail.com"`
  - *(전역 `~/.gitconfig`는 변경하지 않고 이 프로젝트 로컬 `.git/config`에만 유지)*
- **Git 추적 금지 항목 (`.gitignore` 유지 필수)**:
  - `ref/` (기존 아카이브 및 `ref/.git-legacy`)
  - `docs/` (개발문서는 로컬 + Notion으로만 관리, GitHub 푸시 금지)
  - `.env`, `.env.*` (`!.env.example`만 예외)

## 2. Vercel 배포 & 환경변수 체크리스트

- **프로젝트 설정 (`Settings → Build & Deployment`)**:
  - `Framework Preset`: **`Next.js`** *(초기 클론 실패 시 `Other`로 잡혀 `404 NOT_FOUND`가 발생할 수 있음)*
  - `Root Directory`: 비움 / `Build Command`, `Output Directory`: 기본값
- **필수 환경변수 (모두 `Config` / Sensitive 끔, `Production` 체크)**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(또는 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)*
  - `NEXT_PUBLIC_SITE_URL` (`https://compazplay.com` 또는 임시 `https://compazplay-portal.vercel.app`)
  - `NEXT_PUBLIC_COOKIE_DOMAIN` (`.compazplay.com`)
  - `NEXT_PUBLIC_OAUTH_PROVIDERS` (`google,github`)
- **환경변수 변경 후**: `NEXT_PUBLIC_*`는 빌드 타임에 인라인되므로 반드시 **`Use existing Build Cache` 해제 후 Redeploy**합니다.
- **URL 안전성**: `layout.tsx`의 `metadataBase`는 `resolveMetadataBase()`를 통해 `https://` 누락 시에도 빌드 실패(`ERR_INVALID_URL`)를 방지합니다.

## 3. Notion 개발문서 업로드 루틴

개발 진행·트러블슈팅·아키텍처 변경 시 `docs/DEVELOPMENT_LOG.md`를 업데이트한 뒤 Notion에 동기화합니다:

1. `.env`에 `NOTION_API_KEY`와 `NOTION_DOCS_PARENT_ID` (`32cae63d-a5eb-80f1-9e10-eccd0f76e7ef`, `Notion API page`)가 있는지 확인합니다.
2. 문서 내 API 키·시크릿 문자열이 없도록 검수합니다.
3. 아래 명령으로 업로드합니다 (동명 기존 페이지를 자동 아카이브 후 최신본 생성):
   ```bash
   node scripts/notion-docs.mjs --upload 32cae63d-a5eb-80f1-9e10-eccd0f76e7ef docs/DEVELOPMENT_LOG.md
   ```
4. 연결된 다른 Notion 페이지를 찾으려면 `node scripts/notion-docs.mjs --list`를 실행합니다.

## 4. 배포 전 필수 검증 명령

```bash
npm test
npm run typecheck
npm run build
```
