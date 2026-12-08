-- ============================================================
-- 017_seed_docker_site_additive.sql
-- 컨테이너 자유항(https://www.compazplay.com/docker) 정식 개방 시드
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 기존 18개 교육 테이블·RLS·RPC 무변경
--       portal_sites / portal_realm_configs / portal_realm_units 멱등 upsert
-- ============================================================

-- 1) portal_sites: 컨테이너 자유항 (Docker) 등록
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
  'docker-academy',
  '컨테이너 자유항 (Docker)',
  '헥사리스 행성 첫 개방 대륙 — 컨테이너 · Dockerfile · 레이어 캐시 · 볼륨 · 네트워크 · Docker Compose 6거점 SLG 아카데미',
  'https://www.compazplay.com/docker',
  'course',
  'Docker',
  'authenticated',
  'supabase_sso',
  30,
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

-- 2) portal_realm_configs: 컨테이너 자유항(docker) 권역 정식 개방 설정
insert into public.portal_realm_configs (
  realm_key,
  status,
  access_policy,
  display_name,
  subtitle,
  notice_banner,
  direct_site_url,
  sort_order
)
values (
  'docker',
  'open',
  'all',
  '컨테이너 자유항',
  '컨테이너 자유항 · Docker & 컨테이너 아카데미',
  null,
  'https://www.compazplay.com/docker',
  30
)
on conflict (realm_key) do update set
  status = excluded.status,
  access_policy = excluded.access_policy,
  display_name = excluded.display_name,
  subtitle = excluded.subtitle,
  notice_banner = excluded.notice_banner,
  direct_site_url = excluded.direct_site_url,
  sort_order = excluded.sort_order;

-- 3) portal_realm_units: 컨테이너 자유항 6개 정식 거점(chapter) 등록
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
    'docker',
    'docker-01',
    'chapter',
    '제1부두 — 규격 화물과 컨테이너 입문',
    '가상머신과 컨테이너의 차이, 이미지·컨테이너 생명주기와 docker run 기초 운용',
    10,
    true,
    'inherit',
    '{"resourceUrl": "/docker/01_containers/index.html"}'::jsonb
  ),
  (
    'docker',
    'docker-02',
    'chapter',
    '제2공방 — Dockerfile 설계와 이미지 빌드',
    'FROM·WORKDIR·COPY·RUN·CMD·ENTRYPOINT 명령어 설계와 docker build 실전',
    20,
    true,
    'inherit',
    '{"resourceUrl": "/docker/02_dockerfile/index.html"}'::jsonb
  ),
  (
    'docker',
    'docker-03',
    'chapter',
    '제3창고 — 레이어 캐시와 멀티스테이지 최적화',
    'UnionFS 레이어 캐시 전략, .dockerignore, 멀티스테이지 빌드로 경량 이미지 최적화',
    30,
    true,
    'inherit',
    '{"resourceUrl": "/docker/03_layers/index.html"}'::jsonb
  ),
  (
    'docker',
    'docker-04',
    'chapter',
    '제4금고 — 볼륨과 바인드 마운트 영속성',
    'Named Volume, Bind Mount, tmpfs 비교와 컨테이너 재시작에도 유지되는 데이터 영속성 설계',
    40,
    true,
    'inherit',
    '{"resourceUrl": "/docker/04_volumes/index.html"}'::jsonb
  ),
  (
    'docker',
    'docker-05',
    'chapter',
    '제5운하 — 브리지 네트워크와 컨테이너 통신',
    '사용자 정의 브리지 네트워크, 내부 DNS 서비스 디스커버리, 포트 포워딩과 격리 구성',
    50,
    true,
    'inherit',
    '{"resourceUrl": "/docker/05_network/index.html"}'::jsonb
  ),
  (
    'docker',
    'docker-06',
    'chapter',
    '제6선단 — Docker Compose 멀티 컨테이너 편대',
    'compose.yml 서비스·볼륨·네트워크 선언, depends_on·헬스체크 기반 멀티 컨테이너 오케스트레이션',
    60,
    true,
    'inherit',
    '{"resourceUrl": "/docker/06_compose/index.html"}'::jsonb
  )
on conflict (realm_key, unit_key) do update set
  unit_type = excluded.unit_type,
  title = excluded.title,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible,
  access_policy = excluded.access_policy,
  payload = excluded.payload;
