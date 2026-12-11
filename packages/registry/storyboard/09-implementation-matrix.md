# 구현 기준 매트릭스 · 스토리보드 대조표 (개발 기준점)

[← 스토리보드 목차](../STORYBOARD.md)

> **기준일**: 2026-12-11  
> 이 문서는 스토리보드의 모든 장소·권역·시스템이 실제 코드·DB·관리자 통제에 어떻게 매핑되어 있는지 추적하는 **공식 개발 기준표**입니다. 새로운 기능을 구현하거나 권역을 개방할 때마다 이 표를 함께 갱신합니다.

---

## 1. 중앙 거점 & 핵심 시스템

| 스토리보드 항목 | 구현 상태 | 경로 / 앱 | 관리자 통제 | 비고 / 다음 목표 |
| :--- | :---: | :--- | :--- | :--- |
| **아스트롤라베 환성** (성해 2D 고지도 · 지구 지도 · 항해 혼천의) | `운영 중` | `apps/portal` (`/`, `/?view=atlas2d\|starsea`) | `/admin/realms` 실시간 반영 | 지구 + 6대 행성 · 16대 대륙 숨김·잠금·URL/공지 오버라이드 지원 · **SPEC-003 & IMP-02/03/04 완료**: 성해 100% 풀블리드 캔버스·`useAtlasZoomPan` 줌/팬·지구 및 6대 행성 2D 고지도 단일 소스 텍스처 구체(`IMP-04`)·클릭 가능한 최상위 석조 워프게이트·8파트너 승선 명부 팝오버·지구 2D 지도 7대 영지+극지 2곳(`IMP-03`)·상단 통합 지도 전환 바 |
| **지구 탐사** (공통 기초 · 입문 거점 · 피토니아·타불라 · 북극 Git · 남극 Ping9) | `운영 중` | `apps/portal` (`/expedition/nearfield`) · `apps/python` (`www.compazplay.com/python` · 6거점 SLG + 심화 도감 6종) | `/admin/realms/nearfield` · `/admin/realms/python` | 입문 거점 + `피토니아 공방`(Python 3 Pyodide + `/python` 심화 6거점) + `타불라 서고`(브라우저 SQL 실행·3미션 자동 채점) + 북극 Git · 남극 Ping9 공통 기초 · 전 거점 즉시 이동 및 워크벤치 스크롤 정상화 |
| **쉘터** (성좌의 틈 · 3단계 힌트) | `운영 중` | `apps/portal` (`/shelter`) | `/admin/realms/shelter` | 귀환 포털(`?from=...&return=...`) 연동 · Docker·Git·Python·ML·Web 포함 전 권역 3단계 힌트 및 출발 권역 자동 선택·펼침 완료 |
| **생츄어리** (마스터 ★1~★3 · 그랜드마스터) | `운영 중` | `apps/portal` (`/sanctuary` 내부 지도 · `/admin/roadmaps` 인증 발급) | `/admin/roadmaps` | 3구역 인터랙티브 내부 지도(`마스터 인증실` · `별의 회랑` · `그랜드마스터 전당`) 구현 완료 |
| **워프게이트 · 리카호 · 6대 행성** (성간 항로 프로토콜라) | `운영 중` | `apps/portal` (`/planets/[planetKey]` · `/planets/earth` → `/?view=atlas2d` 리다이렉트 · `/langlia` → `/planets/langlia` 영구 리다이렉트) | `/admin/realms/*` | 환성 앞바다 고대 석조 워프게이트 → 리카호 출항 → **SPEC-004 완료**(단일 SSOT `planets-config.ts` · 7대 지형 등급 · 길드 마스터리 HUD · `/langlia` 영구 리다이렉트) · **SPEC-005 완료**: 6대 길드 행성 100dvh 6-Zone 풀스크린 2D 대항해 고지도 SLG 스테이지 + 6종 16:9 고지도 일러스트 + SVG 폴백 + 2D↔천문 구체 뷰 전환 + `/planets/earth` → `/?view=atlas2d` 리다이렉트 통합 및 쉘터 소환·지구 귀환 연동 |
| **원정대 · 아스트롤라베 집결소** (반 · Class) | `운영 중` | `apps/portal` (`/muster` 집결소 · `/admin/classes` 원정대 콘솔) | `/admin/classes` | 집결 코드 합류(`join_expedition_by_code`), 원정대 깃발·문장·모토·공동 목표 문장(`여명의 문장` 등), 원정 일지 순위 구현 완료 (`014_expedition_banners_and_muster_additive.sql`) |
| **정찰대 · 원정대 내부 리그** (3~6인 · 용병단 비활성) | `운영 중` | `apps/portal` (`/muster` 정찰대·개척 기록판 · `/admin/classes` 정찰대 운영) | `/admin/classes` | 3~6인 편성, `정찰조→정찰대→선봉대`, 1인 평균 순위, 개척전, 1:1 정찰 대결, 정찰 기록(답변 +5 조각), 용병단 비활성 안내 (`015_scout_parties_and_league_additive.sql`) |
| **길드 전당 · 장인 시험장 · 개인/길드 랭킹** | `운영 중` | `apps/portal` (`/guilds`, `/`, `/admin/ranking`) | `/admin/ranking` · `/admin/roadmaps` | 6대 길드 등록·12종 실무 의뢰·30문항 장인 온라인 인증 시험·5단계 탐험 등급 DB 영속화 (`008`, `016`) + 행성 마스터 시 리카호 동물 선원(8/8) 승선 연동 |
| **통합 관리자 & 사용자 모드 테스트** | `운영 중` | `apps/portal` (`/admin/*`) | 총괄 관리자 전용 (`is_admin()`) | `compaz_view_mode=user` 쿠키로 학생 시점 실시간 검증 + Ping9 관리자 통합 완료 |

---

## 2. 지구 · 6대 행성 · 16대 기술 대륙 구현 현황

| 행성 (길드) | 대륙 (`realm_key`) | 구현 상태 | 앱 / 도메인 | 관리자 콘텐츠 통제 |
| :--- | :--- | :---: | :--- | :--- |
| **지구** (공통 기초) | **북극 Git 보관소** (`git`) | `정식 운영` | `apps/git` (`www.compazplay.com/git` · 6거점 SLG + 심화 도감 6종 + `/north-pole` 시뮬레이터 + `/north-pole/lessons` Tier C 17레슨 자동 채점 실습 · SPEC-002) | `/admin/realms/git` (6개 거점 숨김·권역 잠금·도감 URL 오버라이드·공지 게이트) |
| **지구** (공통 기초) | **남극 Ping9 기지** (`network`) | `운영 중` | `apps/ping9` (`ping9.compazplay.com`) | `/admin/ping9` (트랙·레슨 일괄 반별 공개) + `/admin/realms` |
| **시큐라 행성** (보안) | **쉘리아 대륙** (`linux`) | `운영 중` | `apps/linux` (`linux.compazplay.com`) | `/admin/realms/linux` (10개 챕터별 숨김·권역 잠금 게이트) |
| **시큐라 행성** (보안) | **크립토스 요새섬** (`crypto`) | `예정` | — | `/admin/realms/crypto` (상태·티저·URL 오버라이드) |
| **헥사리스 행성** (인프라) | **미러포지 계곡** (`virtualization`) | `예정` | — | `/admin/realms/virtualization` |
| **헥사리스 행성** (인프라) | **컨테이너 자유항** (`docker`) | `정식 운영` | `apps/docker` (`www.compazplay.com/docker` · 6거점 SLG + 심화 도감 6종) | `/admin/realms/docker` (6개 거점 숨김·권역 잠금·공지 게이트) |
| **헥사리스 행성** (인프라) | **헬름스피어 군도** (`kubernetes`) | `예정` | — | `/admin/realms/kubernetes` |
| **헥사리스 행성** (인프라) | **스트라투스 고원** (`cloud`) | `예정` | — | `/admin/realms/cloud` |
| **아스키아 행성** (프론트엔드) | **히페리아 대륙** (`hyperia`) | `운영 중` | `apps/hyperia` (`www.compazplay.com/hyperia` · 6거점 SLG + 심화 도감 6종) | `/admin/realms/hyperia` (6개 거점 숨김·권역 잠금·공지 게이트) |
| **아스키아 행성** (프론트엔드) | **컴포넨타 군도** (`componenta`) | `예정` | — | `/admin/realms/componenta` |
| **불리아 행성** (풀스택) | **청사진 군도** (`sweng`) | `운영 중` | `apps/sw` (`www.compazplay.com/sw`) | `/admin/realms/sweng` (6개 영지 숨김·권역 잠금·공지 게이트) |
| **불리아 행성** (풀스택) | **톱니바퀴 조선소** (`cicd`) | `예정` | — | `/admin/realms/cicd` |
| **불리아 행성** (풀스택) | **세르바 대륙** (`serva`) | `예정` | — | `/admin/realms/serva` |
| **로지카 행성** (데이터) | **메트리카 평원** (`data`) | `운영 중` | `apps/data` (`www.compazplay.com/data`) | `/admin/realms/data` (6개 영지 숨김·권역 잠금·공지 게이트) |
| **랑글리아 행성** (AI) | **그라디엔트 고원** (`ml`) | `운영 중` | `apps/ml` (`www.compazplay.com/ml` · 6거점 SLG + 심화 도감 6종) | `/admin/realms/ml` (6개 거점 숨김·권역 잠금·공지 게이트) |
| **랑글리아 행성** (AI) | **오라클 그래프 성채** (`agent`) | `예정` | — | `/admin/realms/agent` |

---

## 3. DB 마이그레이션 기준 (`supabase/migrations/`)

- `001` ~ `006`: 포털 사이트 마스터, 로드맵, 길드 인증, 초기 시드
- `007_unified_admin_additive.sql`: 통합 관리자 감사 로그·뷰
- `008_ranking_system_additive.sql`: 개인·길드 랭킹 시스템
- `009_signup_approval_toggle_additive.sql`: 전역 가입 승인제 토글(`portal_settings`)
- `010_realm_control_additive.sql`: 전 권역 중앙 통제(`portal_realm_configs`, `portal_realm_class_access`, `portal_realm_units`, `portal_unit_class_rules`, `get_effective_realm_manifest`)
- `011_seed_git_site_additive.sql`: 북극 Git 보관소 정식 개방 시드(`portal_sites` `git-academy`, `portal_realm_configs` `git=open`, `portal_realm_units` 6거점 · SPEC-002)
- `012_unify_static_academy_paths_additive.sql`: 정적 SLG 아카데미 3종(`git-academy`, `sw`, `data`) URL을 단일 포털 경로형(`https://www.compazplay.com/{git,sw,data}`)으로 통합 (`scripts/sync-static-academies.mjs` + `apps/portal/next.config.ts` rewrites)
- `013_seed_python_site_additive.sql`: 피토니아 공방 Python 아카데미 정식 개방 시드(`portal_sites` `python-academy` → `https://www.compazplay.com/python`, `portal_realm_configs` `python=open`, `portal_realm_units` 6거점 SLG + 심화 도감 6종)
- `014_expedition_banners_and_muster_additive.sql`: 원정대 깃발·문장·모토(`portal_expedition_profiles`) 및 집결소 합류·조회 RPC(`join_expedition_by_code`, `get_my_expeditions`) 추가
- `015_scout_parties_and_league_additive.sql`: 정찰대 5개 테이블(`portal_scout_parties`, `portal_scout_members`, `portal_scout_notes`, `portal_scout_fragments`, `portal_scout_duels`) 및 3~6인 편성·답변 자동 적립·1인 평균 내부 리그 집계 RPC 5종 추가
- `016_guild_hall_artisan_and_ranks_additive.sql`: 길드 등록·실무 의뢰·장인 온라인 시험·탐험 등급 영속화 4개 테이블(`portal_guild_memberships`, `portal_guild_quest_submissions`, `portal_artisan_exam_attempts`, `portal_explorer_ranks`) 및 자동 승급 RPC 5종 추가
- `017_seed_docker_site_additive.sql`: 컨테이너 자유항 Docker 아카데미 정식 개방 시드(`portal_sites` `docker-academy` → `https://www.compazplay.com/docker`, `portal_realm_configs` `docker=open`, `portal_realm_units` 6거점 SLG + 심화 도감 6종)
- `018_auto_approve_on_signup_additive.sql`: 신규 가입자(이메일·OAuth) 무조건 자동 승인 트리거(`trg_portal_auto_approve_new_user`) 등록 및 기존 미승인·대기 계정 일괄 승인 처리
- `019_content_cms_additive.sql`: 7개 행성 · 16개 대륙 통합 콘텐츠 CMS(`portal_content_items`, `portal_content_revisions`), 원자적 배포·공개 조회 RPC(`publish_portal_content_revision`, `get_published_realm_contents`), `/admin/content` 3-Pane 스튜디오 · `/api/cms/[realmKey]` · `compaz-cms-loader.js` Fallback-First 연동 (프로덕션 DB `sqyamqlvrhignebhtazb` 적용 완료)
- `020_admin_audit_rbac_additive.sql`: 불변 관리자 운영 감사 로그(`portal_admin_audit_logs`) · 3단계 RBAC(`portal_admin_roles`, `get_my_admin_role`) · `/admin/audit` 콘솔 · CMS/권역 액션 자동 감사 로깅 · `/admin/sites` 이중 헤더 정리 (프로덕션 DB `sqyamqlvrhignebhtazb` 적용 완료)
- `021_seed_ml_and_hyperia_additive.sql`: 그라디엔트 고원 ML(`ml-academy` → `https://www.compazplay.com/ml`) · 히페리아 대륙 Web(`hyperia-academy` → `https://www.compazplay.com/hyperia`) 정식 개방 시드(`portal_sites`, `portal_realm_configs`, `portal_realm_units` 각 6거점 SLG)
- `022_scout_season_settlement_additive.sql`: 정찰대 리그 시즌 관리(`portal_scout_seasons`) · 수상 스냅샷(`portal_scout_season_awards`) 및 원자적 시즌 정산(Settlement) RPC 확장

---

## 4. 다음 개발 우선순위 (스토리보드 기준)

> **Sprint 3 완료 반영**: 랑글리아 `그라디엔트 고원(ml)` · 아스키아 `히페리아 대륙(hyperia)` 2대 대륙 개방, 정적 아카데미 공용 SSO 단일 번들화 및 `esm.sh` 외부 CDN 의존 제거, 6대 길드장 포트레이트 일러스트 적용, Web Audio SFX 사운드 엔진 탑재, `data-qa` 셀렉터 및 Playwright E2E 스모크 체계 구축, 정찰대 시즌 정산(Settlement) DB/RPC 기반 구축 완료.

1. **잔여 예정 대륙 순차 개방**: 시큐라 행성 `크립토스 요새섬(crypto)` · 헥사리스 행성 `미러포지 계곡(virtualization)` · `헬름스피어 군도(kubernetes)` · `스트라투스 고원(cloud)` 및 아스키아/불리아/랑글리아 잔여 대륙 순차 개방
2. **정찰대 시즌 자동 마감 스케줄러 & 수상 명예의 전당 UI**: `022_scout_season_settlement_additive.sql` 기반 관리자 시즌 정산 콘솔 및 `/muster` 시즌 수상 배지·명예의 전당 노출 고도화
3. **CI/CD 게이트 자동화 & 프로덕션 관측성 강화**: GitHub Actions 기반 `pnpm harness` · Playwright E2E 자동 검증 파이프라인 연동 및 전 권역 CMS 배포 자동 검증 고도화
