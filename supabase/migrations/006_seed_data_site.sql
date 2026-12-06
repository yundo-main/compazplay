-- ============================================================
-- compazplay Portal — Seed Data Analysis Academy (006)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 테이블·데이터 무변경, portal_sites 멱등(upsert) 등록
-- ============================================================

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
  'data',
  '데이터 분석 아카데미 · 메트리카 평원',
  'EDA, 통계 기반 정제, 가설검정·A/B 테스트, 회귀 모델 구축, 의사결정 대시보드까지 전략 대화형으로 익히는 데이터 분석 아카데미입니다.',
  'https://data.compazplay.com',
  'course',
  null,
  'authenticated',
  'supabase_sso',
  40,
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
