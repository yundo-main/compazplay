# 저장소 구조와 프로젝트 경계

저장소 `yundo-main/ping9-edu`의 제품은 **PING9 Edu** 하나다. ping9-app 본체(`apps/web` — Tauri 데스크톱 + GitHub Pages 웹)는 T0.75에서 제거했고, 그 기록은 git 이력과 `docs/task-logs/`(T-시리즈)에 남아 있다.

| 제품 | 내용 | 배포 |
|---|---|---|
| **PING9 Edu** | 네트워크 진도별 학습도구 — 레슨·자동 채점 | Vercel 프로젝트 `ping9-edu` (Root Directory `edu/app`) → `ping9-edu.vercel.app` |

> 코어 공유의 계약과 연결부(seam)는 [core-sharing.md](core-sharing.md)에 따로 정리했다.

## 레이어

```
┌─ 제품 셸 ─────────────────────────────────────────┐
│  edu/app         PING9 Edu 셸 (Vercel)            │
│    lesson-player.tsx EditorApp 임베드 + 채점       │
│    auth·login        Supabase 로그인              │
│  edu/core        edu 전용 로직 — 레슨·채점 (순수 TS) │
├─ 공용 코어 (제품을 모른다) ─────────────────────────┤
│  packages/editor   시뮬레이터 화면 — 플랫폼을 모른다 │
│  packages/engine   시뮬레이션 엔진 — 순수 TS        │
│  packages/shared   타입·스키마·검증 — 순수 TS       │
└───────────────────────────────────────────────────┘
```

## 의존 규칙 (자동 검사됨 — `pnpm check:imports`)

| 파일 위치 | 가져올 수 있는 것 | 금지 |
|---|---|---|
| `packages/shared` | 없음 (최하위) | react·vite·tauri — 순수 TS |
| `packages/engine` | `@ping9/shared` | react·vite·tauri — 순수 TS |
| `packages/editor` | `@ping9/engine`, `@ping9/shared`, react | `@tauri-apps/*` — 플랫폼은 prop으로 받는다 |
| `edu/app` | `@ping9/editor`, `engine`, `shared`, `@ping9/edu-core` | `apps/*` (옛 본체), `@ping9/web` |
| `edu/core` | `@ping9/engine`, `@ping9/shared` | `apps/*`, UI 프레임워크 |
| 어디든 | 패키지 **이름**으로만 import | 상대 경로로 패키지 밖 탈출(`../../packages/…`) — exports 우회 금지 |

핵심 규칙 한 줄: **공용 코어(packages)는 제품 셸을 모른다.**

## 엔진 공유 방식

- **워크스페이스 소스 참조** — `package.json`의 `"@ping9/engine": "workspace:*"`가 소스(`src/index.ts`)를 직접 가리킨다. npm 배포 없이 같은 저장소의 HEAD가 그대로 들어간다
- **버전은 항상 같은 저장소 커밋** — 엔진을 고치면 다음 Vercel 빌드부터 반영된다
- **번들은 제품 것** — 빌드 산출물(`edu/app/dist`)은 제품별로 따로 만들어진다

## 새 코드를 둘 곳 — 결정표

| 코드가 무엇인가 | 위치 |
|---|---|
| 재사용 타입·검증 | `packages/shared` |
| 시뮬레이션 동작 (장비·프로토콜·CLI) | `packages/engine` |
| 편집기 화면 부품 (캔버스·터미널·패널) | `packages/editor` |
| Edu 전용 UI (레슨 목록·채점 결과) | `edu/app` |
| 레슨 데이터·채점 로직 | `edu/core` — UI 없는 순수 TS |
| Edu 스펙·기록 | `edu/docs/` — Task는 E-시리즈 |
| 옛 본체 계획·기록 | `docs/` — T-시리즈는 T0.75에서 동결 |

## 사이트 소스코드 구조 (파일 수준)

### edu/app/src — Edu 셸 (React)

| 파일 | 역할 |
|---|---|
| `main.tsx` / `app.tsx` | 엔트리·라우팅 (해시 라우트) |
| `shell.tsx` | 사이드바 내비(그룹: 소통·학습·도구·기록·설정)·상태 셸 |
| `dashboard.tsx` | 학생 대시보드 — 학습 현황 타일·캘린더·시작하기 |
| `lesson-list.tsx` | 레슨 목록·트랙 (단원 카드, 노출 레슨) |
| `lesson-player.tsx` | 레슨 플레이어 — EditorApp 임베드·과제 패널·자동 채점 |
| `lesson-state.ts` | 레슨 진행 서버 자동 저장·이어하기 (E6.155) |
| `practice.tsx` | 자유 연습 호스트 — 저장·내보내기·모바일 안내 |
| `progress.ts` / `calendar.tsx` | 진도 데이터·학습 캘린더 |
| `teacher-dashboard.tsx` / `classes.ts` | 교사 대시보드·학급·과제 |
| `qna.tsx` / `notices.tsx` / `comments.tsx` | Q&A·공지·레슨 댓글 |
| `auth.ts` / `auth-page.tsx` / `withdraw.tsx` | Supabase 로그인·게스트·탈퇴 |
| `base-converter.tsx` | 진법 변환 도구 |
| `theme.ts` / `theme-pick.tsx` / `themes.css` | 테마 상태·선택 화면·테마 토큰 |
| `index.css` | 셸 전역 스타일 (사이드바·카드·캘린더) |
| `markdown.tsx` | 브리프 마크다운 렌더 |
| `check-label.ts` | 채점 항목 라벨 |
| `topology-thumb*.tsx` / `penguin-3d.tsx` | 레슨 카드 썸네일·3D 펭귄 |
| `assets/` | 로고·아이콘 이미지 (테마별 병행) |

### packages — 공용 코어

| 위치 | 역할 |
|---|---|
| `editor/src/app.tsx` | 에디터 앱 — 상단 바·모드 전환·좌우 패널 배치 |
| `editor/src/components/` | canvas(토폴로지 SVG)·palette(장비 목록, 떠 있는 패널)·inspector·terminal·대화상자들 |
| `editor/src/styles/editor.css` | 에디터 전역 스타일 |
| `engine/src/cli/` | 장비별 CLI 파서·명령 |
| `engine/src/devices/` | PC·서버·스위치·라우터·cloud·vtep 동작 |
| `engine/src/kernel/` | 시뮬레이션 커널 — 패킷 전달·ARP·라우팅 |
| `engine/src/protocols/` | 프로토콜 구현 (TCP/UDP·HTTP·DNS·VPN…) |
| `engine/src/simulator.ts` / `runtime.ts` | 시뮬레이션 루프·실시간 실행 |
| `shared/src/` | Document 스키마·타입·검증 (최하위, 순수 TS) |

### edu — Edu 전용

| 위치 | 역할 |
|---|---|
| `core/src/lesson.ts` / `grader.ts` | 레슨 형식·채점 로직 (순수 TS) |
| `core/src/lessons/*.json` | 레슨 데이터 — 토폴로지·checks·브리프 |
| `db/*.sql` | 테이블·RLS·RPC 정의 — Supabase SQL Editor에서 수동 적용 |
| `db/backup.sh` / `db/BACKUP.md` | DB 백업 스크립트와 가이드 |
| `db/schema-inspect.sql` | 실DB 구조 조회 (읽기 전용) |
| `docs/` | 개발 계획·task-logs (E-시리즈) |

## 검사와 배포 분리

- `pnpm check`가 `check:imports`를 먼저 돌려 경계 위반을 커밋 전에 잡는다
- main push → `ci.yml`의 check가 돌고, Vercel은 `edu/`,`packages/`가 바뀐 커밋만 배포한다(Ignored Build Step)

## 분리 이력

원래 이 저장소에는 ping9-app 본체(`apps/web`)와 PING9 Edu가 같이 있었고 "두 제품은 서로를 모른다"는 경계를 지켰다. 2026-11-26 T0.75에서 본체를 제거하고 저장소를 `yundo-main/ping9-edu`로 옮겼다 — Edu가 유일한 제품이 됐지만 코어/셸 경계는 그대로 유지한다. 나중에 다른 제품이 코어 위에 올라도 같은 계약이 적용된다.
