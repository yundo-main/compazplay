# PING9 Edu

PING9 시뮬레이터(`packages/engine` + `packages/shared`)를 기반으로 한 **교육용 도구** — 이 저장소의 유일한 제품으로 Vercel에 배포한다. (옛 본체 `apps/`는 T0.75에서 제거됐다)

- 배포 주소: **https://ping9-edu.vercel.app** (Vercel 프로젝트 이름 `ping9-edu`, 프로젝트 ID `prj_FlKFlMRIYRjSVsKs2mul12EJh11e`)

## 문서

- [docs/README.md](docs/README.md) — **Edu 스펙 문서 모음**
- [docs/dev-plan.md](docs/dev-plan.md) — 개발 계획과 소스 트리 제안
- [../docs/repo-structure.md](../docs/repo-structure.md) — 저장소 구조와 경계 규칙 (공용 문서)

## 분리 규칙

| 항목 | 내용 |
|---|---|
| 디렉터리 | `edu/` — 제품 셸(`edu/app`)과 edu 전용 로직(`edu/core`). 코어(`packages/`) 코드와 섞이지 않는다 |
| 의존 방향 | `edu/app → packages/*(editor·engine·shared), edu/core`만 허용 |
| 배포 | `edu/app` → Vercel 프로젝트 — 저장소의 유일한 배포 채널 |
| 저장소 | `yundo-main/ping9-edu` — 엔진·코어와 같은 저장소라 변경이 자동으로 반영된다 (버전 공유) |
| 스펙 문서 | `edu/docs/` — 작업 기록은 `edu/docs/task-logs/`의 E-시리즈 (옛 본체 T-시리즈는 `docs/task-logs/`에 이력으로) |

## 로컬 실행

```bash
pnpm install
pnpm --filter @ping9/edu dev
```

## Vercel 연결 (대시보드에서 한 번만)

1. 새 프로젝트 → 이 저장소를 가져온다. **프로젝트 이름을 `ping9-edu`로** 지으면 기본 주소가 `ping9-edu.vercel.app`이 된다
2. **Root Directory**를 `edu/app`으로 설정한다 — 그러면 `edu/app/vercel.json`이 적용된다
3. **Ignored Build Step**에 `git diff HEAD^ HEAD --quiet -- edu/ packages/`를 넣으면 edu와 패키지가 바뀐 커밋만 배포된다
4. 환경변수·도메인은 이 프로젝트의 설정에만 생긴다 — 저장소에 다른 배포 채널은 없다

## 수동 배포 (CLI)

Git 연동 없이 CLI로 바로 올릴 수도 있다 — 저장소 **루트**에서 실행한다 (프로젝트의 `rootDirectory: edu/app` 설정이 루트 기준이라 `edu/app` 안에서 deploy하면 경로가 꼬인다):

```bash
vercel link --yes --project ping9-edu       # 한 번만
vercel pull --yes --environment=production  # 설정·env 다운로드
vercel build --prod                         # 로컬 빌드 → .vercel/output
vercel deploy --prebuilt --prod             # 프로덕션 배포
```

- 로컬 빌드라 pnpm 워크스페이스(`@ping9/*`)를 그대로 해결한다
- CLI가 만드는 `.vercel/`, `.env.local`은 gitignore 대상 — 커밋하지 않는다
- 도메인 관리: `vercel domains add <도메인> ping9-edu` — 프로젝트 도메인으로 붙여야 프로덕션 배포를 따라간다
## Supabase Auth 설정

프로젝트: `etquisloivqtbjjdbduk` (리전 도쿄 `ap-northeast-1`). 클라이언트 env는 `VITE_SUPABASE_URL`·`VITE_SUPABASE_ANON_KEY` — Vercel Production env와 `edu/app/.env.local`에 둘 다 들어가 있다.

- 이메일 로그인: `mailer_autoconfirm`이 켜져 있어 확인 메일 없이 가입 즉시 로그인된다. 비밀번호 최소 길이는 플랫폼 하한인 6자.
- 테이블(public 스키마, 전부 RLS) — 도메인별로:
  - 학습 기록: `progress`(통과)·`attempts`(채점 시도)·`lesson_states`(진행 자동 저장, E6.155)
  - 학급: `classes`·`class_members`·`class_teachers`·`assignments`·`lesson_classes`
  - 커뮤니티: `lesson_comments`·`notices`·`qna_posts`·`qna_comments`
  - 승인·권한: `admins`·`approved_students`·`approved_teachers`·`student_requests`·`teacher_requests`
  - 계정: `withdrawn_users`(탈퇴 유예)
  - 본인/반 교사 행만 열린다. 참가는 `join_class(code)` RPC. 구조 정의는 `edu/db/*.sql`, 실DB 조회는 `edu/db/schema-inspect.sql`.

### 백업과 구조 조회

- 백업·복원·구조 조회는 [db/BACKUP.md](db/BACKUP.md) — `edu/db/backup.sh` 사용법과 연결 문자열 준비, 복원 절차가 있다.

### 소셜 로그인 (Google)

provider는 이미 켜져 있고(`external_google_enabled`) Site URL·리다이렉트 허용 목록도 설정됐다 — **Google 자격증명만 넣으면 된다**:

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth 동의 화면 설정 → 클라이언트 ID 만들기 (웹 애플리케이션)
2. 승인된 리다이렉션 URI에 등록: `https://etquisloivqtbjjdbduk.supabase.co/auth/v1/callback`
3. Supabase 대시보드 → Authentication → Sign In / Providers → Google에 **Client ID + Client Secret** 입력 후 저장

코드는 `signInWithGoogle()`(`edu/app/src/auth.ts`)이 그대로 동작한다 — 버튼은 로그인/가입 화면에 이미 있다.
