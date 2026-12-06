-- ============================================================================
-- Seed foundational Explorer Roadmaps: Arctic Git Vault & Tabula Peninsula SQL
-- Idempotent additive-only seed (preserves existing roadmaps and edu tables)
-- ============================================================================

insert into public.portal_roadmaps (slug, title, description, level, is_active)
values
  (
    'git-version-control',
    '북극 Git 보관소 · Git 사용법 마일스톤',
    '북극 코드 보관소에서 로컬 커밋(init·add·commit), 브랜치 분기·병합, GitHub PR 협업, 충돌 해결과 릴리즈 태그까지 실전 Git 사용법을 익히는 기초 권역입니다.',
    'beginner',
    true
  ),
  (
    'sql-database-foundation',
    '타불라 반도 · SQL 데이터베이스 탐험',
    '관계형 데이터 조회(SELECT), 테이블 결합(JOIN), 집계(GROUP BY), 인덱스 최적화까지 완주하는 북동부 기초 권역입니다.',
    'beginner',
    true
  )
on conflict (slug) do nothing;

-- Seed 4 steps for git-version-control (only if not yet present)
insert into public.portal_roadmap_steps (
  roadmap_id, step_order, title, description, estimated_hours
)
select r.id, s.step_order, s.title, s.description, s.estimated_hours
from public.portal_roadmaps r
cross join (
  values
    (10, '1단계: Git 저장소 초기화와 첫 커밋 (init · add · commit)', '작업 디렉토리, 스테이징 영역, 커밋 히스토리의 3단계 흐름과 좋은 커밋 메시지를 익힙니다.', 1.5),
    (20, '2단계: 브랜치 분기와 안전한 병합 (branch · switch · merge)', '기능별 작업 브랜치를 생성하고 Fast-Forward 및 3-Way 병합 흐름을 실습합니다.', 2.0),
    (30, '3단계: 원격 저장소 연동과 Pull Request 협업 (push · pull · PR)', 'GitHub 원격 저장소에 브랜치를 올리고 코드 리뷰와 PR 머지 절차를 수행합니다.', 2.0),
    (40, '4단계: 병합 충돌 해결과 되돌리기·릴리즈 (conflict · revert · tag)', '충돌 구간을 직접 해결하고 안전한 이력 복구(restore/revert) 및 버전 태그 캡스톤을 완수합니다.', 2.5)
) as s(step_order, title, description, estimated_hours)
where r.slug = 'git-version-control'
  and not exists (
    select 1 from public.portal_roadmap_steps existing
    where existing.roadmap_id = r.id and existing.step_order = s.step_order
  );

-- Seed 4 steps for sql-database-foundation (only if not yet present)
insert into public.portal_roadmap_steps (
  roadmap_id, step_order, title, description, estimated_hours
)
select r.id, s.step_order, s.title, s.description, s.estimated_hours
from public.portal_roadmaps r
cross join (
  values
    (10, '1단계: SELECT 필터링과 정렬', '핵심 조건절과 정렬로 원하는 행을 정확히 조회합니다.', 1.5),
    (20, '2단계: JOIN 아치교 테이블 결합', 'PK·FK 관계를 이해하고 INNER/LEFT JOIN을 설계합니다.', 2.0),
    (30, '3단계: GROUP BY 집계와 HAVING', '대량 트랜잭션 데이터를 지표 단위로 요약합니다.', 2.0),
    (40, '4단계: 인덱스 성소와 실행 계획 최적화', '복합 인덱스와 윈도우 함수로 실전 쿼리 캡스톤을 완료합니다.', 2.5)
) as s(step_order, title, description, estimated_hours)
where r.slug = 'sql-database-foundation'
  and not exists (
    select 1 from public.portal_roadmap_steps existing
    where existing.roadmap_id = r.id and existing.step_order = s.step_order
  );
