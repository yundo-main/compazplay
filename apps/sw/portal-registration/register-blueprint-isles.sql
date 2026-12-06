-- compazplay 메인 포털(compazplay.com) 지도/목록 등록용 비파괴(Additive-only) SQL
-- 대상 Supabase 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- sw.compazplay.com (청사진 군도) + linux.compazplay.com (쉘리아 대륙 리눅스 실습실) 멱등 등록

INSERT INTO public.portal_sites (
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
VALUES
  (
    'sw',
    '청사진 군도 (SW 공학)',
    '요구사항 항구 · 공정의 섬(SDLC) · 제도의 섬(UML)을 항해 지도로 탐험하는 소프트웨어 공학 학습 사이트입니다.',
    'https://sw.compazplay.com',
    'docs',
    'SW',
    'authenticated',
    'supabase_sso',
    20,
    true
  ),
  (
    'linux',
    '쉘리아 대륙 (Linux 실습실)',
    '브라우저에서 바로 실행되는 인터랙티브 리눅스 쉘·파일시스템·권한 시뮬레이터 실습 환경입니다.',
    'https://linux.compazplay.com',
    'lab',
    'LAB',
    'authenticated',
    'supabase_sso',
    30,
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  title       = EXCLUDED.title,
  description = EXCLUDED.description,
  url         = EXCLUDED.url,
  category    = EXCLUDED.category,
  badge       = EXCLUDED.badge,
  visibility  = EXCLUDED.visibility,
  auth_mode   = EXCLUDED.auth_mode,
  sort_order  = EXCLUDED.sort_order,
  is_active   = EXCLUDED.is_active;

-- 등록 결과 검증
SELECT slug, title, url, category, visibility, auth_mode, sort_order, is_active
FROM public.portal_sites
WHERE slug IN ('ping9-edu', 'sw', 'linux')
ORDER BY sort_order;
