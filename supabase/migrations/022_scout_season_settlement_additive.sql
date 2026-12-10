-- ============================================================================
-- 022_scout_season_settlement_additive.sql
-- 정찰대 리그 시즌 관리 및 원자적 시즌 정산(Settlement) 스냅샷 확장
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 기존 18개 교육 테이블·RLS·RPC 무변경
--       SELECT는 authenticated 허용, 쓰기 및 정산 RPC는 public.is_admin() 전용
-- ============================================================================

-- 1) 정찰대 리그 시즌 테이블
create table if not exists public.portal_scout_seasons (
  id uuid primary key default gen_random_uuid(),
  season_key text unique not null,
  title text not null,
  status text not null default 'active'
    check (status in ('active', 'settled', 'archived')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  settled_at timestamptz,
  settled_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_scout_seasons_status_starts_at
  on public.portal_scout_seasons (status, starts_at desc);

create index if not exists idx_portal_scout_seasons_settled_by
  on public.portal_scout_seasons (settled_by)
  where settled_by is not null;

-- 2) 정찰대 시즌 정산 수상 기록 테이블
create table if not exists public.portal_scout_season_awards (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.portal_scout_seasons(id) on delete cascade,
  party_id uuid not null,
  class_id uuid,
  rank integer not null check (rank >= 1),
  avg_score numeric(10, 2) not null default 0,
  award_badge text not null,
  created_at timestamptz not null default now(),
  unique (season_id, party_id)
);

create index if not exists idx_portal_scout_season_awards_season_rank
  on public.portal_scout_season_awards (season_id, rank);

create index if not exists idx_portal_scout_season_awards_party_id
  on public.portal_scout_season_awards (party_id);

create index if not exists idx_portal_scout_season_awards_class_id
  on public.portal_scout_season_awards (class_id)
  where class_id is not null;

-- ============================================================================
-- 3) RLS 활성화 및 정책 (command별 단일 permissive 정책, TO authenticated)
-- ============================================================================
alter table public.portal_scout_seasons enable row level security;
alter table public.portal_scout_season_awards enable row level security;

do $$
begin
  -- portal_scout_seasons
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_seasons'
      and policyname = 'portal_scout_seasons_select_authenticated'
  ) then
    create policy portal_scout_seasons_select_authenticated
      on public.portal_scout_seasons
      for select
      to authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_seasons'
      and policyname = 'portal_scout_seasons_insert_admin'
  ) then
    create policy portal_scout_seasons_insert_admin
      on public.portal_scout_seasons
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_seasons'
      and policyname = 'portal_scout_seasons_update_admin'
  ) then
    create policy portal_scout_seasons_update_admin
      on public.portal_scout_seasons
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_seasons'
      and policyname = 'portal_scout_seasons_delete_admin'
  ) then
    create policy portal_scout_seasons_delete_admin
      on public.portal_scout_seasons
      for delete
      to authenticated
      using (public.is_admin());
  end if;

  -- portal_scout_season_awards
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_season_awards'
      and policyname = 'portal_scout_season_awards_select_authenticated'
  ) then
    create policy portal_scout_season_awards_select_authenticated
      on public.portal_scout_season_awards
      for select
      to authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_season_awards'
      and policyname = 'portal_scout_season_awards_insert_admin'
  ) then
    create policy portal_scout_season_awards_insert_admin
      on public.portal_scout_season_awards
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_season_awards'
      and policyname = 'portal_scout_season_awards_update_admin'
  ) then
    create policy portal_scout_season_awards_update_admin
      on public.portal_scout_season_awards
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_scout_season_awards'
      and policyname = 'portal_scout_season_awards_delete_admin'
  ) then
    create policy portal_scout_season_awards_delete_admin
      on public.portal_scout_season_awards
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- ============================================================================
-- 4) 기본 활성 시즌 시드 (멱등)
-- ============================================================================
insert into public.portal_scout_seasons (season_key, title, status)
values ('2026-S1', '2026 시즌 1 · 비나리아 원정 리그', 'active')
on conflict (season_key) do nothing;

-- ============================================================================
-- 5) 원자적 시즌 정산 RPC (SECURITY DEFINER, set search_path = '', 총괄 관리자 전용)
--    각 원정대(class_id)별 상위 정찰대(1~3위)를 스냅샷해 수상 기록을 저장하고
--    시즌 상태를 'settled'로 전환한 뒤 JSON 요약을 반환합니다.
-- ============================================================================
create or replace function public.settle_scout_season(p_season_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_season_key text := trim(coalesce(p_season_key, ''));
  v_season record;
  v_settled_at timestamptz := now();
  v_award_count integer := 0;
  v_class_count integer := 0;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if not public.is_admin() then
    raise exception '총괄 관리자만 정찰대 시즌을 정산할 수 있습니다.';
  end if;

  if v_season_key = '' then
    raise exception '정산할 시즌 키(season_key)를 입력해 주세요.';
  end if;

  select
    s.id,
    s.season_key,
    s.title,
    s.status,
    s.starts_at,
    s.ends_at
  into v_season
  from public.portal_scout_seasons s
  where s.season_key = v_season_key
  for update;

  if v_season.id is null then
    raise exception '시즌(%)을 찾을 수 없습니다.', v_season_key;
  end if;

  if v_season.status <> 'active' then
    raise exception '활성(active) 상태의 시즌만 정산할 수 있습니다. (현재 상태: %)', v_season.status;
  end if;

  with party_members as (
    select
      m.party_id,
      count(distinct m.user_id)::integer as member_count
    from public.portal_scout_members m
    group by m.party_id
  ),
  party_fragments as (
    select
      f.party_id,
      coalesce(sum(f.fragments), 0)::numeric as total_fragments
    from public.portal_scout_fragments f
    where f.created_at <= coalesce(v_season.ends_at, v_settled_at)
    group by f.party_id
  ),
  ranked_parties as (
    select
      p.id as party_id,
      p.class_id,
      case
        when coalesce(pm.member_count, 0) > 0 then
          round((coalesce(pf.total_fragments, 0) / pm.member_count::numeric), 2)::numeric(10, 2)
        else 0::numeric(10, 2)
      end as avg_score,
      coalesce(pf.total_fragments, 0) as total_fragments,
      row_number() over (
        partition by p.class_id
        order by
          case
            when coalesce(pm.member_count, 0) > 0 then
              round((coalesce(pf.total_fragments, 0) / pm.member_count::numeric), 2)
            else 0
          end desc,
          coalesce(pf.total_fragments, 0) desc,
          p.created_at asc,
          p.id asc
      )::integer as rnk
    from public.portal_scout_parties p
    left join party_members pm on pm.party_id = p.id
    left join party_fragments pf on pf.party_id = p.id
    where coalesce(pm.member_count, 0) > 0
  ),
  inserted_awards as (
    insert into public.portal_scout_season_awards (
      season_id,
      party_id,
      class_id,
      rank,
      avg_score,
      award_badge
    )
    select
      v_season.id,
      rp.party_id,
      rp.class_id,
      rp.rnk,
      rp.avg_score,
      case rp.rnk
        when 1 then 'gold_compass'
        when 2 then 'silver_astrolabe'
        when 3 then 'bronze_sextant'
        else 'vanguard_ribbon'
      end
    from ranked_parties rp
    where rp.rnk <= 3
    on conflict (season_id, party_id) do update set
      class_id = excluded.class_id,
      rank = excluded.rank,
      avg_score = excluded.avg_score,
      award_badge = excluded.award_badge
    returning class_id
  )
  select
    count(*)::integer,
    count(distinct class_id)::integer
  into v_award_count, v_class_count
  from inserted_awards;

  update public.portal_scout_seasons
  set
    status = 'settled',
    settled_at = v_settled_at,
    settled_by = v_uid
  where id = v_season.id;

  return jsonb_build_object(
    'season_id', v_season.id,
    'season_key', v_season.season_key,
    'title', v_season.title,
    'status', 'settled',
    'settled_at', v_settled_at,
    'settled_by', v_uid,
    'award_count', v_award_count,
    'class_count', v_class_count
  );
end;
$$;

revoke all on function public.settle_scout_season(text) from public, anon;
grant execute on function public.settle_scout_season(text) to authenticated;
