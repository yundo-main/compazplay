-- ============================================================
-- compazplay Portal — Update Ping9 & Seed sw/linux sites (005)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 테이블·데이터 무변경, portal_sites 멱등(upsert) 등록
-- ============================================================

update public.portal_sites
set url = 'https://ping9.compazplay.com'
where slug = 'ping9-edu'
  and url like '%ping9-edu.vercel.app%';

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
values
  (
    'sw',
    'SW 공학 아카데미 · 청사진 군도',
    '요구사항 정의(BRD·SRS), SDLC 개발 방법론, UML 2.5 다이어그램 설계를 인터랙티브하게 학습하는 SW 공학 가이드입니다.',
    'https://sw.compazplay.com',
    'docs',
    'SSO',
    'authenticated',
    'supabase_sso',
    20,
    true
  ),
  (
    'linux',
    '리눅스 쉘 실습 랩 · 쉘리아 대륙',
    '브라우저 내 가상 터미널과 프로세스·권한·네트워크 상태 시각화 시뮬레이터로 리눅스 실전을 익히는 실습 랩입니다.',
    'https://linux.compazplay.com',
    'lab',
    'SSO',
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
