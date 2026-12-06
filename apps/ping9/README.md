# PING9 Edu

네트워크 장비(PC, Server, Switch(L2·L3·LB), Hub, Router)를 배치·연결하고, CLI로 설정해 ping의 과정과 실패 원인을 눈으로 확인하는 네트워크 시뮬레이터 위에 **레슨·자동 채점·진도 관리**를 얹은 교육용 웹 서비스입니다. **Vercel**에 배포합니다 ([ping9-edu.vercel.app](https://ping9-edu.vercel.app)).

> 이 저장소는 `yundo-main/ping9-app`에서 갈라졌습니다 — ping9-app 본체(`apps/web`, Tauri 데스크톱 + GitHub Pages 웹)는 T0.75에서 제거했고, 그 이력은 git 이력과 `docs/task-logs/`(T-시리즈)에 남아 있습니다.

| 내용 | 위치 |
|---|---|
| Edu 개발 계획·스펙 | [edu/docs/](edu/docs/README.md) — [dev-plan.md](edu/docs/dev-plan.md) |
| Edu Task별 진행 기록 | [edu/docs/task-logs/](edu/docs/task-logs/README.md) — E-시리즈 |
| 옛 본체 계획 문서 | [docs/project-plan/](docs/project-plan/README.md) — 팀 시절 산출물 ("PacketTracer WEB"은 옛 이름) |
| 옛 본체 Task 기록 | [docs/task-logs/](docs/task-logs/README.md) — T-시리즈 (T0.75에서 동결) |
| 저장소 구조·경계 규칙 | [docs/repo-structure.md](docs/repo-structure.md), [docs/core-sharing.md](docs/core-sharing.md) |
| 작업 규칙 | [CLAUDE.md](CLAUDE.md) |

## 시작하기

Node 24 (`>=24.19 <25`, `.nvmrc`는 24.22.2)와 pnpm 12.16.1이 필요합니다.

```bash
corepack enable        # pnpm 명령을 켭니다. 권한 오류가 나면: npm install -g pnpm@12.16.1
pnpm install
pnpm check             # lint, 타입 검사, 테스트, 빌드를 차례로 실행
pnpm dev               # Edu 개발 서버 (http://localhost:5173, 점유 중이면 다음 포트)
```

시스템 기본 `node`가 24가 아닌 경우(예: Homebrew로 `node@24`를 keg-only로 설치한 Mac):

```bash
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
pnpm dev
```

## 구조

pnpm 모노레포. 의존 방향은 `edu → packages/*`뿐입니다. 경계와 의존 규칙은 [docs/repo-structure.md](docs/repo-structure.md) — `pnpm check:imports`가 자동으로 지키게 합니다.

| 폴더 | 내용 |
|---|---|
| `packages/shared` | 엔진·화면이 함께 쓰는 타입·Zod 스키마·검증·포트 규칙·예시 자료 |
| `packages/engine` | 시뮬레이션 엔진. 브라우저와 Node의 기능을 쓰지 않는 순수 TypeScript |
| `packages/editor` | 시뮬레이터 화면 패키지 — 캔버스·터미널·인스펙터·재생. `edu/app`이 쓴다. 플랫폼 동작(파일 저장·메뉴)은 prop으로 받는다 (E3.0) |
| `edu/app` | PING9 Edu 제품 셸 — 레슨 플레이어·로그인·대시보드. Vercel 프로젝트 ([edu/README.md](edu/README.md)) |
| `edu/core` | 레슨 데이터·채점 로직 — UI 없는 순수 TS (`@ping9/edu-core`) |
| `docs/` | 구조·가이드 문서, 옛 본체의 `project-plan/`·`task-logs/`(T-시리즈 이력) |
| `edu/docs/` | Edu 스펙 문서와 task-logs(E-시리즈) |
| `scripts/` | `check-secrets.mjs`(비밀값 검사), `check-imports.mjs`(경계 검사) |
| `.github/workflows/` | `ci.yml`(check) |
| `edu/app/vercel.json` | Vercel 배포 설정 — **Vercel 관련 내용은 전부 edu에서 진행**한다 |

### `packages/shared/src/` 세부 역할

| 파일 | 역할 |
|---|---|
| `document.ts` | `Device`·`Link`·`TopologyDocument` 정의와 `PORT_NAMES`(장비별 포트 이름·수) |
| `schema.ts`, `validate.ts` | 저장 파일 스키마(Zod)와 토폴로지 검증 |
| `view.ts` | 화면에 보이는 장비 뷰 타입 — 포트 상태, ARP·MAC·라우팅 표, 배운 경로 |
| `trace.ts`, `codes.ts` | 추적 이벤트 타입과 이유 코드·메시지 |
| `command.ts`, `console.ts` | 명령(`dispatch`) 타입과 콘솔 입출력 타입 |

### `packages/engine/src/` 세부 역할

| 폴더 | 역할 |
|---|---|
| `kernel/` | 장비 종류를 모르는 이산 사건 커널 (가상 시계 + 사건 큐) |
| `devices/` | PC, Server(HTTP·DNS·FTP·NTP·SSH 서비스), Hub, Switch·L3 Switch(VLAN 포워딩·SVI), LB, Router(정적 라우팅·RIP·GRE/IPsec VPN·루프백), Cloud(1.0.0.0/8을 /30으로 자른 가상 ISP 망 — 포트별 RIP 스피커) 모델 |
| `protocols/` | ARP, IPv4 호스트, 전송 계층, iptables 필터 |
| `cli/` | Cisco IOS 유사 CLI(Switch·Router), VyOS·Linux 라우터 CLI, Linux·Windows PC·서버 콘솔, SSH 원격 세션 |
| `reducer/` | Document 변경 명령 처리기. 불변, 거부 시 무변경 |
| `runtime.ts` | 장비 모델 관리 — 모델 생성, 프레임 전달, 타이머, RIP 경로 교환, 스냅샷 뷰 채우기 |
| `views.ts`, `topology.ts` | 스냅샷 뷰 계산과 링크·포트 조회 도우미 |
| `simulator.ts` | 화면과 engine의 유일한 경계. `load`/`dispatch`/`console`/`getSnapshot`/`subscribe`/`undo`/`redo` |

### `packages/editor/src/` 세부 역할

| 폴더 | 역할 |
|---|---|
| `components/` | 캔버스, 터미널 창, 속성·링크 패널, 패킷 카드, 클라우드 내부 구조 창 등 화면 부품 |
| `replay/` | ping·경로 교환 재생의 단계·타임라인 계산 |
| `terminal/` | 터미널 상태, 키 처리, 명령 큐, ping 출력 간격 |
| `format/`, `messages/` | 포트·주소·케이블 표시 문자열과 사용자 메시지 |
| `styles/` | `editor.css` — 편집기 전체 스타일 (`@ping9/editor/editor.css`로 import) |
| `simulator.ts` | 엔진 Simulator 인스턴스와 React의 연결 (`useSnapshot`) |
| `topology-file.ts` | 토폴로지 파일 저장·불러오기 (저장 창 같은 플랫폼 동작은 앱이 prop으로 넘김) |
| `app.tsx` | `EditorApp` — 편집기 화면 뼈대. 화면 상태만 들고 나머지는 engine 스냅샷에서 읽음 |
| `index.ts` | 공개 표면 — `EditorApp`, `MenuActions`, `simulator`, `useSnapshot` |

### `edu/app/src/` 세부 역할

| 파일 | 역할 |
|---|---|
| `app.tsx` | 해시 라우팅 뼈대 — `#/lessons`·`#/lesson/<id>`·`#/login`·`#/dashboard` |
| `lesson-player.tsx` | 레슨 플레이어 — `EditorApp` 임베드 + 단계 안내 + 채점 버튼 |
| `lesson-list.tsx`, `dashboard.tsx`, `teacher-dashboard.tsx` | 레슨 목록, 학생 대시보드, 교사 대시보드(반·과제·막힘 분석) |
| `auth.ts`, `auth-page.tsx` | Supabase 세션 관리와 로그인·가입 화면 (이메일·Google·GitHub·게스트) |
| `progress.ts`, `classes.ts` | 진도 저장(Supabase)과 반·과제 데이터 |
| `penguin-3d.tsx`, `topology-thumb*.tsx` | three.js 3D 펭귄·장비 썸네일 |
| `markdown.tsx`, `check-label.ts` | 레슨 본문 렌더와 채점 항목 라벨 |

### `edu/core/src/` 세부 역할

| 파일 | 역할 |
|---|---|
| `lesson.ts`, `lessons/` | 레슨 타입·Zod 스키마와 JSON 레슨 데이터 (`lessons/index.ts`가 `LESSONS`로 묶음) |
| `grader.ts` | 채점기 — Check 다섯 종을 평가, 채점기가 직접 ping을 쳐 확인 |

### 개발자

원본 프로젝트: [TL-cg11/PING9](https://github.com/TL-cg11/PING9) — 웹 기반 네트워크 시뮬레이터
- Do-yoon Sung (TL-cg11, 성도윤)
- Seon-yu Yong (yysong1249, 용선유)
- Seon-young Min (ssunyoung2, 민선영)

PING9 Edu — 교육용 도구 (Vercel)
- jarrod kim
