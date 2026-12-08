-- ============================================================
-- 013_seed_python_site_additive.sql
-- 피토니아 공방(https://www.compazplay.com/python) 정식 개방 시드
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 기존 18개 교육 테이블·RLS·RPC 무변경
--       portal_sites / portal_realm_configs / portal_realm_units 멱등 upsert
-- ============================================================

-- 1) portal_sites: 피토니아 공방 · Python 아카데미 등록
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
  'python-academy',
  '피토니아 공방 · Python 아카데미',
  '들여쓰기 기초 문법, 컬렉션과 제어문, 함수·입출력·모듈, 예외·정규식, 객체지향 클래스와 실전 프로젝트까지 파이썬 핵심을 전략 대화형으로 익히는 피토니아 공방 아카데미입니다.',
  'https://www.compazplay.com/python',
  'course',
  'Python',
  'authenticated',
  'supabase_sso',
  22,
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

-- 2) portal_realm_configs: 피토니아 공방(python) 권역 정식 개방 설정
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
  'python',
  'open',
  'all',
  '피토니아 공방',
  '피토니아 공방 · 파이썬 프로그래밍 아카데미',
  null,
  '/python',
  22
)
on conflict (realm_key) do update set
  status = excluded.status,
  access_policy = excluded.access_policy,
  display_name = excluded.display_name,
  subtitle = excluded.subtitle,
  notice_banner = excluded.notice_banner,
  direct_site_url = excluded.direct_site_url,
  sort_order = excluded.sort_order;

-- 3) portal_realm_units: 피토니아 공방 6개 정식 거점(chapter) 등록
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
    'python',
    '01_basics',
    'chapter',
    '01 · 들여쓰기 입구 공방',
    '변수, 자료형, 연산자, 문자열 처리와 파이썬 들여쓰기 문법 기초',
    10,
    true,
    'inherit',
    '{"resourceUrl": "/python/01_basics/index.html"}'::jsonb
  ),
  (
    'python',
    '02_collections_control',
    'chapter',
    '02 · 컬렉션 선반실',
    '리스트·튜플·딕셔너리·집합 자료구조와 조건문·반복문·컴프리헨션 제어 흐름',
    20,
    true,
    'inherit',
    '{"resourceUrl": "/python/02_collections_control/index.html"}'::jsonb
  ),
  (
    'python',
    '03_functions_io_modules',
    'chapter',
    '03 · 태엽 함수 작업대',
    '함수 정의, 매개변수와 스코프, 파일 입출력, 표준 라이브러리와 모듈 구조화',
    30,
    true,
    'inherit',
    '{"resourceUrl": "/python/03_functions_io_modules/index.html"}'::jsonb
  ),
  (
    'python',
    '04_exceptions_regex',
    'chapter',
    '04 · 예외·정규식 관측실',
    'try/except/finally 예외 처리 패턴과 re 모듈 기반 정규표현식 텍스트 분석',
    40,
    true,
    'inherit',
    '{"resourceUrl": "/python/04_exceptions_regex/index.html"}'::jsonb
  ),
  (
    'python',
    '05_oop_classes',
    'chapter',
    '05 · 클래스 설계 대장간',
    '클래스·인스턴스, 캡슐화·상속·다형성, 매직 메서드와 객체지향 모델링',
    50,
    true,
    'inherit',
    '{"resourceUrl": "/python/05_oop_classes/index.html"}'::jsonb
  ),
  (
    'python',
    '06_projects',
    'chapter',
    '06 · 실전 공방 프로젝트실',
    '데이터 처리·자동화·CLI 미니 프로젝트를 통한 파이썬 종합 실전 완성',
    60,
    true,
    'inherit',
    '{"resourceUrl": "/python/06_projects/index.html"}'::jsonb
  )
on conflict (realm_key, unit_key) do update set
  unit_type = excluded.unit_type,
  title = excluded.title,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible,
  access_policy = excluded.access_policy,
  payload = excluded.payload;
