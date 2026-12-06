-- DB 구조 조회 (읽기 전용) — Supabase SQL Editor에서 실행하면 public 스키마의
-- 테이블·컬럼·제약·인덱스·RLS 정책·함수를 결과 탭으로 보여 준다.
-- edu/db/*.sql 파일들이 실제 DB에 반영됐는지 확인할 때 쓴다.

-- 1. 테이블 목록 + RLS 켜짐 여부 + 행 수 대략치
select
  c.relname                                            as table_name,
  case when c.relrowsecurity then '🔒 on' else '⚠ off' end as rls,
  c.reltuples::bigint                                  as rows_estimate,
  obj_description(c.oid, 'pg_class')                               as comment
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

-- 2. 컬럼 구조 — 테이블별 컬럼·타입·null 허용·기본값
select
  table_name,
  ordinal_position as pos,
  column_name,
  data_type ||
    case
      when character_maximum_length is not null then '(' || character_maximum_length || ')'
      when numeric_precision is not null and numeric_scale is not null then '(' || numeric_precision || ',' || numeric_scale || ')'
      else ''
    end as type,
  case when is_nullable = 'YES' then 'null' else 'not null' end as nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 3. 제약 — 기본 키·외래 키·유니크·체크
select
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name  as references_table,
  ccu.column_name as references_column
from information_schema.table_constraints tc
left join information_schema.key_column_usage kcu
  on kcu.constraint_schema = tc.constraint_schema
 and kcu.constraint_name   = tc.constraint_name
 and kcu.table_name        = tc.table_name
left join information_schema.constraint_column_usage ccu
  on ccu.constraint_schema = tc.constraint_schema
 and ccu.constraint_name   = tc.constraint_name
 and tc.constraint_type    = 'FOREIGN KEY'
where tc.table_schema = 'public'
order by tc.table_name, tc.constraint_type, tc.constraint_name, kcu.ordinal_position;

-- 4. 인덱스 (기본 키용 자동 인덱스 제외)
select
  tablename  as table_name,
  indexname  as index_name,
  indexdef   as definition
from pg_indexes
where schemaname = 'public'
  and indexname not like '%_pkey'
order by tablename, indexname;

-- 5. RLS 정책 — 어떤 역할이 어떤 행을 볼 수 있는지
select
  tablename  as table_name,
  policyname as policy_name,
  cmd        as command,
  roles,
  qual         as using_expression,
  with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 6. 함수(RPC) — join_class·leaderboard 같은 서버 함수
select
  p.proname  as function_name,
  pg_get_function_arguments(p.oid)  as arguments,
  pg_get_function_result(p.oid)     as returns,
  case p.prosecdef when true then 'security definer' else 'security invoker' end as security,
  l.lanname  as language
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
join pg_language l  on l.oid = p.prolang
where n.nspname = 'public'
order by p.proname;

-- 7. 트리거
select
  event_object_table as table_name,
  trigger_name,
  event_manipulation as event,
  action_timing      as timing,
  action_statement   as statement
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;
