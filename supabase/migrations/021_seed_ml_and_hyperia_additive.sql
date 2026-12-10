-- ============================================================
-- 021_seed_ml_and_hyperia_additive.sql
-- 그라디엔트 고원(ML, /ml) & 히페리아 대륙(Hyperia, /hyperia) 정식 개방 시드
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 기존 18개 교육 테이블·RLS·RPC 무변경
--       portal_sites / portal_realm_configs / portal_realm_units 멱등 upsert
-- ============================================================

-- 1) portal_sites: 그라디엔트 고원 (ML) & 히페리아 대륙 (Hyperia) 등록
--    (category check constraint: 'course' | 'lab' | 'docs' | 'tool')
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
    'ml-academy',
    '그라디엔트 고원 (Machine Learning)',
    '랑글리아 행성 첫 개방 대륙 — 지도 학습 · 회귀/분류 · 피처 엔지니어링 · 교차 검증 · 앙상블 · MLOps 6거점 SLG 아카데미',
    'https://www.compazplay.com/ml',
    'course',
    'ML',
    'authenticated',
    'supabase_sso',
    40,
    true
  ),
  (
    'hyperia-academy',
    '히페리아 대륙 (HTML · CSS · JS)',
    '아스키아 행성 첫 개방 대륙 — 시맨틱 HTML · 반응형 CSS · 디자인 토큰 · DOM 이벤트 · 비동기 Fetch · 웹 성능 6거점 SLG 아카데미',
    'https://www.compazplay.com/hyperia',
    'course',
    'Web',
    'authenticated',
    'supabase_sso',
    50,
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

-- 2) portal_realm_configs: ml & hyperia 권역 정식 개방 설정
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
values
  (
    'ml',
    'open',
    'all',
    '그라디엔트 고원',
    '그라디엔트 고원 · 머신러닝 & 모델링 아카데미',
    null,
    'https://www.compazplay.com/ml',
    40
  ),
  (
    'hyperia',
    'open',
    'all',
    '히페리아 대륙',
    '히페리아 대륙 · HTML · CSS · JavaScript 웹 표준 아카데미',
    null,
    'https://www.compazplay.com/hyperia',
    50
  )
on conflict (realm_key) do update set
  status = excluded.status,
  access_policy = excluded.access_policy,
  display_name = excluded.display_name,
  subtitle = excluded.subtitle,
  notice_banner = excluded.notice_banner,
  direct_site_url = excluded.direct_site_url,
  sort_order = excluded.sort_order;

-- 3) portal_realm_units: ml 6거점 + hyperia 6거점 등록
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
  -- 그라디엔트 고원 (ml) 6거점
  (
    'ml',
    '01_ml_foundations',
    'chapter',
    '제1고원 — 머신러닝 기초와 지도 학습 입문',
    '지도·비지도 학습의 구분, 훈련/검증 분할, 과적합과 일반화 오차의 기초 원리',
    10,
    true,
    'inherit',
    '{"resourceUrl": "/ml/01_ml_foundations/index.html"}'::jsonb
  ),
  (
    'ml',
    '02_regression_classification',
    'chapter',
    '제2능선 — 회귀와 분류 모델 설계',
    '선형·로지스틱 회귀, 결정 경계와 경사 하강법을 통한 예측 모델 학습 실전',
    20,
    true,
    'inherit',
    '{"resourceUrl": "/ml/02_regression_classification/index.html"}'::jsonb
  ),
  (
    'ml',
    '03_feature_engineering',
    'chapter',
    '제3관측소 — 피처 엔지니어링과 전처리',
    '결측치 처리, 스케일링, 범주형 인코딩과 도메인 파생 변수로 모델 성능 끌어올리기',
    30,
    true,
    'inherit',
    '{"resourceUrl": "/ml/03_feature_engineering/index.html"}'::jsonb
  ),
  (
    'ml',
    '04_model_evaluation',
    'chapter',
    '제4측량대 — 교차 검증과 평가 지표 해석',
    'K-Fold 교차 검증, 혼동 행렬, 정밀도·재현율·F1·ROC-AUC 지표 해석과 임계값 조정',
    40,
    true,
    'inherit',
    '{"resourceUrl": "/ml/04_model_evaluation/index.html"}'::jsonb
  ),
  (
    'ml',
    '05_ensemble_tuning',
    'chapter',
    '제5성채 — 앙상블 학습과 하이퍼파라미터 튜닝',
    '랜덤 포레스트·그래디언트 부스팅 비교와 그리드·랜덤 탐색 기반 하이퍼파라미터 최적화',
    50,
    true,
    'inherit',
    '{"resourceUrl": "/ml/05_ensemble_tuning/index.html"}'::jsonb
  ),
  (
    'ml',
    '06_mlops_deployment',
    'chapter',
    '제6전초기지 — MLOps 파이프라인과 모델 배포',
    '학습-추론 파이프라인 패키징, 데이터 드리프트 모니터링과 안정적인 모델 서빙 운영',
    60,
    true,
    'inherit',
    '{"resourceUrl": "/ml/06_mlops_deployment/index.html"}'::jsonb
  ),
  -- 히페리아 대륙 (hyperia) 6거점
  (
    'hyperia',
    '01_semantic_html',
    'chapter',
    '제1공방 — 시맨틱 HTML과 웹 접근성',
    '문서 아웃라인, 랜드마크 태그, 폼 레이블과 ARIA 속성으로 견고한 웹 뼈대 설계',
    10,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/01_semantic_html/index.html"}'::jsonb
  ),
  (
    'hyperia',
    '02_css_layout',
    'chapter',
    '제2제도실 — Flexbox·Grid 반응형 레이아웃',
    '박스 모델, Flexbox 1차원 정렬, CSS Grid 2차원 배치와 미디어 쿼리 반응형 설계',
    20,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/02_css_layout/index.html"}'::jsonb
  ),
  (
    'hyperia',
    '03_design_tokens',
    'chapter',
    '제3아틀리에 — CSS 변수와 디자인 토큰',
    '커스텀 프로퍼티, 타이포그래피 스케일, 색상 대비와 재사용 가능한 스타일 시스템 구성',
    30,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/03_design_tokens/index.html"}'::jsonb
  ),
  (
    'hyperia',
    '04_dom_events',
    'chapter',
    '제4회랑 — DOM 조작과 이벤트 흐름',
    'DOM 트리 탐색, 이벤트 버블링·위임, 상태 기반 UI 갱신과 안전한 입력 검증 패턴',
    40,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/04_dom_events/index.html"}'::jsonb
  ),
  (
    'hyperia',
    '05_async_fetch',
    'chapter',
    '제5항구 — 비동기 JavaScript와 Fetch 통신',
    'Promise·async/await, Fetch API 에러 처리, 로딩/재시도 상태와 클라이언트 데이터 동기화',
    50,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/05_async_fetch/index.html"}'::jsonb
  ),
  (
    'hyperia',
    '06_web_performance',
    'chapter',
    '제6등대 — 브라우저 렌더링과 웹 성능 최적화',
    '임계 렌더링 경로, Core Web Vitals(LCP·CLS·INP), 리소스 지연 로딩과 캐시 전략',
    60,
    true,
    'inherit',
    '{"resourceUrl": "/hyperia/06_web_performance/index.html"}'::jsonb
  )
on conflict (realm_key, unit_key) do update set
  unit_type = excluded.unit_type,
  title = excluded.title,
  summary = excluded.summary,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible,
  access_policy = excluded.access_policy,
  payload = excluded.payload;
