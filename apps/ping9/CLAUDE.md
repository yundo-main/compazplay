# PING9 Edu

네트워크 장비를 배치·연결하고 CLI로 설정해 통신을 실습하는 시뮬레이터 코어 위에 레슨·자동 채점을 얹은 교육용 웹 서비스. `TL-cg11/PING9`(3인 팀 프로젝트) → `yundo-main/ping9-app`(1인 fork, 데스크톱 + 웹)로 진행하다가, 2026-11-26에 본체(`apps/web` — Tauri 데스크톱 + GitHub Pages 웹)를 제거하고 Edu만 남겨 이 저장소로 옮겼다 (T0.75).

- 저장소: https://github.com/yundo-main/ping9-edu. 직전 저장소는 `yundo-main/ping9-app`, 그 전은 `TL-cg11/PING9` (옛 PR이 거기 있음). 제거된 본체 코드와 기록은 이 저장소의 git 이력과 `docs/task-logs/`(T-시리즈)에 남아 있다.
- 배포: Vercel 프로젝트 `ping9-edu` → https://ping9-edu.vercel.app. Root Directory `edu/app`, `edu/app/vercel.json`이 설정이다. Git 연동이 push마다 배포하고, Ignored Build Step(`git diff HEAD^ HEAD --quiet -- edu/ packages/`)이 edu·packages 변경 커밋만 배포한다. 데스크톱·GitHub Pages 배포는 T0.75에서 제거했다.
- DB: Supabase 프로젝트 `etquisloivqtbjjdbduk` (도쿄 `ap-northeast-1`) — Auth + public 스키마 테이블 18개. 테이블 목록·설정은 [edu/README.md](edu/README.md), 구조 정의는 `edu/db/*.sql`. 과거 ping9-app 시절의 Neon `ping9-db`는 쓰지 않는다.
- 계획 문서: Edu는 [edu/docs/dev-plan.md](edu/docs/dev-plan.md). [docs/project-plan/README.md](docs/project-plan/README.md)는 옛 본체 팀 시절 산출물 — 문서의 "PacketTracer WEB"은 옛 이름.
- 구조·경계 규칙: [docs/repo-structure.md](docs/repo-structure.md), [docs/core-sharing.md](docs/core-sharing.md)
- 규칙 문서(AD): `_bmad-output/planning-artifacts/architecture/architecture-PacketTracer-WEB-2026-11-05/ARCHITECTURE-SPINE.md` (옛 본체 기준 — 참고용)

## 반드시 지킬 작업 규칙

1. **Task 하나를 진행할 때마다 기록 문서를 새로 만든다.** 위치는 `edu/docs/task-logs/`의 **E-시리즈**. (옛 본체의 T-시리즈는 `docs/task-logs/`에 이력으로 남아 있고 T0.75에서 끝났다.) 파일 이름은 `<Task ID>-<짧은-영문-설명>.md`, 형식은 [docs/task-logs/_TEMPLATE.md](docs/task-logs/_TEMPLATE.md). 진행 방식, 결과, 검증 출력, 계획과 달라진 점을 적는다. 기존 기록 문서에 다른 Task를 이어 쓰지 않는다.
2. 기록 문서는 그 Task의 코드와 **같은 커밋**에 넣고, [edu/docs/task-logs/README.md](edu/docs/task-logs/README.md)에 한 줄을 추가한다.
3. 1인 작업이라 `main`에 직접 커밋한다. 팀 시절의 `feat/<Task ID>-<설명>` 브랜치 + Pull Request 규칙은 쓰지 않는다 (옛 브랜치는 병합 잔재로만 남아 있음).
4. 완료 판단은 [개발 계획 4.3절의 공통 완료 조건](docs/project-plan/04-development-plan.md#43-분해-구조-읽는-법)을 따른다.
5. **커밋 메시지는 영어로 쓴다.** `Co-Authored-By: Claude ...`, "Generated with Claude Code" 같은 AI 표시 줄을 넣지 않는다. 문서 본문은 한국어로 쓴다.
6. 계획 문서와 다르게 구현했으면 기록 문서의 "계획과 달라진 점"에 적는다.
7. **개발 문서를 코드와 같이 갱신한다.** 구조를 바꾸는 Task(파일 추가·이동·역할 변경)는 [docs/repo-structure.md](docs/repo-structure.md)의 소스코드 구조를, DB·백업을 바꾸는 Task는 [edu/db/BACKUP.md](edu/db/BACKUP.md)와 edu/README.md의 DB 절을 **같은 커밋**에서 갱신한다. 문서가 코드와 어긋난 채로 끝내지 않는다. 계획 문서 본문은 필요하면 직접 고친다 — 다만 `docs/project-plan/`은 팀 시절 산출물이라 옛 조건(3인 분담, 웹 배포, Vercel, 본체)이 곳곳에 남아 있을 수 있다.

## 검사와 배포

- `main`에 push하면 GitHub Actions의 `check`가 돈다: 비밀값 형태 검사, 취약점 검사, lint, 타입 검사, 테스트, 빌드. push 전에 `pnpm check`와 `pnpm check:secrets`로 미리 본다.
- 비밀값(토큰, DB 주소, `.env` 파일)은 저장소에 넣지 않는다. `.env.local`·`.vercel/`은 gitignore 대상이다.
- 커밋에는 개인 이메일 대신 GitHub의 noreply 주소를 쓴다. GitHub 설정의 Emails에서 "Keep my email addresses private"와 "Block command line pushes that expose my email"을 켜고, `git config user.email`을 그 화면에 나오는 `<숫자>+<아이디>@users.noreply.github.com`으로 맞춘다.
- 2026-11-05 전에 받은 폴더에서는 push하지 않는다. 옛 커밋이 공개 저장소에 올라간다. 저장소를 새로 받는다.

## 계획 문서와 달라진 결정

[docs/task-logs/T0.1-repo-and-deploy-setup.md](docs/task-logs/T0.1-repo-and-deploy-setup.md)에 기록. 요약: 배포를 "VM 한 대 + Docker Compose + Caddy"에서 Vercel로, DB를 "PostgreSQL 컨테이너"에서 Vercel Marketplace의 무료 Postgres로 바꿨다. 이후 데스크톱 앱 + GitHub Pages로 갔다가(T0.24·T0.63), **2026-11-26에 본체를 제거하고 Vercel의 PING9 Edu만 남겼다** (docs/task-logs/T0.75-remove-apps.md). 03 문서 3.10절과 Story 2.2의 Task는 아직 옛 내용이다.
