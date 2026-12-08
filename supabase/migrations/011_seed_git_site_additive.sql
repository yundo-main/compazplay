-- ============================================================
-- 011_seed_git_site_additive.sql
-- 북극 Git 보관소(https://git.compazplay.com) 정식 개방 시드
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 기존 18개 교육 테이블·RLS·RPC 무변경
--       portal_sites / portal_realm_configs / portal_realm_units 멱등 upsert
-- ============================================================

-- 1) portal_sites: 북극 Git 보관소 · Git 아카데미 등록
insert into public.portal_sites (
  slug,
  title,
  description,
  url,
  category,
  badge,
  visibility,
  auth_mode,
  sort_order,
  is_active
)
values (
  'git-academy',
  '북극 Git 보관소 · Git 아카데미',
  '커밋, 브랜치 전략, 병합·충돌 해결, PR 협업과 원격 동기화까지 버전 관리·협업 실전을 전략 대화형으로 익히는 북극 Git 아카데미입니다.',
  'https://git.compazplay.com',
  'course',
  'Git',
  'authenticated',
  'supabase_sso',
  25,
  true
)
on conflict (slug) do update set
  title = excluded.title,
  description = excluded.description,
  url = excluded.url,
  category = excluded.category,
  badge = excluded.badge,
  visibility = excluded.visibility,
  auth_mode = excluded.auth_mode,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

-- 2) portal_realm_configs: 북극 Git 보관소(git) 권역 정식 개방 설정
insert into public.portal_realm_configs (
  realm_key,
  status,
  access_policy,
  display_name,
  subtitle,
  direct_site_url,
  sort_order
)
values (
  'git',
  'open',
  'all',
  '북극 Git 보관소',
  '북극 Git 보관소 · 버전 관리 · 협업 아카데미',
  'https://git.compazplay.com',
  25
)
on conflict (realm_key) do update set
  status = excluded.status,
  access_policy = excluded.access_policy,
  display_name = excluded.display_name,
  subtitle = excluded.subtitle,
  direct_site_url = excluded.direct_site_url,
  sort_order = excluded.sort_order;

-- 3) portal_realm_units: 북극 Git 보관소 6개 정식 거점(chapter) 등록
insert into public.portal_realm_units (
  realm_key,
  unit_key,
  unit_type,
  title,
  summary,
  sort_order,
  is_visible,
  access_policy,
  payload
)
values
  (
    'git',
    '01_init_stage',
    'chapter',
    '01 · 저장소 초기화 & 스테이징 (init · add · commit)',
    'git init, git status, Working Tree · Staging Area · Repository 3영역과 원자적 커밋 기초',
    1,
    true,
    'inherit',
    '{"resourceUrl": "/01_init_stage/index.html"}'::jsonb
  ),
  (
    'git',
    '02_history_diff',
    'chapter',
    '02 · 이력 탐색 & 변경 비교 (log · diff · show)',
    'git log --oneline --graph, git diff, git show로 커밋 그래프와 변경 이력 추적',
    2,
    true,
    'inherit',
    '{"resourceUrl": "/02_history_diff/index.html"}'::jsonb
  ),
  (
    'git',
    '03_rollback',
    'chapter',
    '03 · 안전한 되돌리기 & 복구 (restore · reset · revert)',
    '작업 트리 복원(restore), 커밋 이동(reset), 협업 안전 되돌리기(revert) 전략 비교',
    3,
    true,
    'inherit',
    '{"resourceUrl": "/03_rollback/index.html"}'::jsonb
  ),
  (
    'git',
    '04_branch_merge',
    'chapter',
    '04 · 브랜치 전략 & 병합·충돌 해결 (branch · merge · conflict)',
    'switch/branch 생성, Fast-Forward · 3-Way Merge, 충돌 구간 해결과 Git Flow',
    4,
    true,
    'inherit',
    '{"resourceUrl": "/04_branch_merge/index.html"}'::jsonb
  ),
  (
    'git',
    '05_github_remote',
    'chapter',
    '05 · 원격 저장소 & GitHub PR 협업 (remote · push · pull · PR)',
    'origin 연결, fetch vs pull, Fork & Pull Request 코드 리뷰 및 협업 워크플로우',
    5,
    true,
    'inherit',
    '{"resourceUrl": "/05_github_remote/index.html"}'::jsonb
  ),
  (
    'git',
    '06_gitlab_ops',
    'chapter',
    '06 · GitLab 운영 & 릴리즈 자동화 (MR · tag · CI/CD)',
    'Merge Request 승인 규칙, 시맨틱 버저닝 태그(tag), GitLab CI/CD 파이프라인 운영',
    6,
    true,
    'inherit',
    '{"resourceUrl": "/06_gitlab_ops/index.html"}'::jsonb
  )
on conflict (realm_key, unit_key) do update set
  unit_type = excluded.unit_type,
  title = excluded.title,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible,
  access_policy = excluded.access_policy,
  payload = excluded.payload;
