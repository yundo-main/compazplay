-- ============================================================================
-- compazplay Individual & Guild Ranking System Additive Migration (008)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only (DROP 금지)
--       개인별(탐험 등급) · 5대 길드별(해역) 랭킹 컬럼 + 집계 RPC 추가
-- ============================================================================

-- 1) portal_explorer_profiles 확장 (새 스토리보드 05-ranks.md 탐험 등급 + 점수)
alter table public.portal_explorer_profiles
  add column if not exists rank_code text not null default 'wanderer'
    check (rank_code in ('wanderer', 'traveler', 'explorer', 'pioneer', 'cartographer'));

alter table public.portal_explorer_profiles
  add column if not exists exploration_score integer not null default 0;

alter table public.portal_explorer_profiles
  add column if not exists bonus_score integer not null default 0;

alter table public.portal_explorer_profiles
  add column if not exists visited_realms text[] not null default '{}'::text[];

create index if not exists idx_portal_explorer_profiles_score
  on public.portal_explorer_profiles (exploration_score desc, updated_at asc);

-- 2) portal_guild_memberships 확장 (길드 기여 점수 · 마스터 ★1~★3 · 그랜드마스터)
alter table public.portal_guild_memberships
  add column if not exists guild_score integer not null default 0;

alter table public.portal_guild_memberships
  add column if not exists sanctuary_stars integer not null default 0
    check (sanctuary_stars between 0 and 3);

alter table public.portal_guild_memberships
  add column if not exists is_grandmaster boolean not null default false;

create index if not exists idx_portal_guild_memberships_guild_score
  on public.portal_guild_memberships (guild_key, guild_score desc);

-- 3) 개인별 종합 랭킹 조회 RPC (이메일 비공개 · 닉네임만 노출)
create or replace function public.get_individual_leaderboard(limit_count integer default 50)
returns table (
  rank_position bigint,
  user_id uuid,
  display_name text,
  rank_code text,
  primary_guild text,
  sanctuary_tier text,
  sanctuary_stars integer,
  is_grandmaster boolean,
  lesson_count integer,
  roadmap_step_count integer,
  total_score integer
)
language sql
security definer
set search_path = ''
as $$
  with active_users as (
    select
      u.id as user_id,
      coalesce(
        nullif(trim(u.raw_user_meta_data->>'display_name'), ''),
        nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
        nullif(trim(u.raw_user_meta_data->>'name'), ''),
        split_part(coalesce(u.email, 'explorer'), '@', 1)
      ) as display_name
    from auth.users u
    where not exists (
      select 1 from public.withdrawn_users w where w.user_id = u.id
    )
  ),
  lesson_counts as (
    select p.user_id, count(*)::integer as cnt
    from public.progress p
    group by p.user_id
  ),
  step_counts as (
    select s.user_id, count(*)::integer as cnt
    from public.portal_student_step_progress s
    where s.status = 'done'
    group by s.user_id
  ),
  top_guild as (
    select distinct on (g.user_id)
      g.user_id,
      g.guild_key,
      g.sanctuary_tier,
      g.sanctuary_stars,
      g.is_grandmaster
    from public.portal_guild_memberships g
    order by
      g.user_id,
      g.is_grandmaster desc,
      case g.sanctuary_tier
        when 'master' then 4
        when 'artisan' then 3
        when 'member' then 2
        else 1
      end desc,
      g.sanctuary_stars desc,
      g.guild_score desc
  ),
  scored as (
    select
      au.user_id,
      au.display_name,
      coalesce(ep.rank_code, 'wanderer') as rank_code,
      tg.guild_key as primary_guild,
      coalesce(tg.sanctuary_tier, 'novice') as sanctuary_tier,
      coalesce(tg.sanctuary_stars, 0) as sanctuary_stars,
      coalesce(tg.is_grandmaster, false) as is_grandmaster,
      coalesce(lc.cnt, 0) as lesson_count,
      coalesce(sc.cnt, 0) as roadmap_step_count,
      (
        coalesce(lc.cnt, 0) * 10
        + coalesce(sc.cnt, 0) * 15
        + (case when coalesce(ep.nearfield_completed_count, 0) >= 6 then 50 else coalesce(ep.nearfield_completed_count, 0) * 5 end)
        + coalesce(ep.bonus_score, 0)
        + (case
            when coalesce(tg.is_grandmaster, false) then 1200
            when tg.sanctuary_tier = 'master' then 500 + (greatest(coalesce(tg.sanctuary_stars, 1), 1) - 1) * 200
            when tg.sanctuary_tier = 'artisan' then 250
            when tg.sanctuary_tier = 'member' then 100
            else 0
          end)
      )::integer as total_score
    from active_users au
    left join public.portal_explorer_profiles ep on ep.user_id = au.user_id
    left join lesson_counts lc on lc.user_id = au.user_id
    left join step_counts sc on sc.user_id = au.user_id
    left join top_guild tg on tg.user_id = au.user_id
  )
  select
    row_number() over (order by s.total_score desc, s.lesson_count desc, s.display_name asc) as rank_position,
    s.user_id,
    s.display_name,
    s.rank_code,
    s.primary_guild,
    s.sanctuary_tier,
    s.sanctuary_stars,
    s.is_grandmaster,
    s.lesson_count,
    s.roadmap_step_count,
    s.total_score
  from scored s
  order by s.total_score desc, s.lesson_count desc, s.display_name asc
  limit greatest(1, least(coalesce(limit_count, 50), 200));
$$;

-- 4) 5대 길드별 랭킹 집계 RPC
create or replace function public.get_guild_leaderboard()
returns table (
  rank_position bigint,
  guild_key text,
  member_count integer,
  certified_count integer,
  total_score integer,
  avg_score integer,
  top_member_name text
)
language sql
security definer
set search_path = ''
as $$
  with guilds(guild_key) as (
    values ('security'), ('infra'), ('frontend'), ('fullstack'), ('data-ai')
  ),
  ind as (
    select * from public.get_individual_leaderboard(200)
  ),
  joined as (
    select
      gm.guild_key,
      gm.user_id,
      gm.sanctuary_tier,
      gm.is_grandmaster,
      coalesce(i.display_name, '탐험가') as display_name,
      coalesce(i.total_score, 0) + gm.guild_score as member_score
    from public.portal_guild_memberships gm
    left join ind i on i.user_id = gm.user_id
    where not exists (
      select 1 from public.withdrawn_users w where w.user_id = gm.user_id
    )
  ),
  agg as (
    select
      g.guild_key,
      count(j.user_id)::integer as member_count,
      count(*) filter (
        where j.sanctuary_tier in ('artisan', 'master') or j.is_grandmaster
      )::integer as certified_count,
      coalesce(sum(j.member_score), 0)::integer as total_score,
      coalesce(round(avg(j.member_score)), 0)::integer as avg_score,
      (
        select j2.display_name
        from joined j2
        where j2.guild_key = g.guild_key
        order by j2.member_score desc, j2.display_name asc
        limit 1
      ) as top_member_name
    from guilds g
    left join joined j on j.guild_key = g.guild_key
    group by g.guild_key
  )
  select
    row_number() over (order by a.total_score desc, a.certified_count desc, a.member_count desc) as rank_position,
    a.guild_key,
    a.member_count,
    a.certified_count,
    a.total_score,
    a.avg_score,
    a.top_member_name
  from agg a
  order by a.total_score desc, a.certified_count desc, a.member_count desc;
$$;

-- 5) 특정 길드 내 개인 TOP 랭킹 조회 RPC
create or replace function public.get_guild_member_leaderboard(
  target_guild text,
  limit_count integer default 30
)
returns table (
  rank_position bigint,
  user_id uuid,
  display_name text,
  sanctuary_tier text,
  sanctuary_stars integer,
  is_grandmaster boolean,
  member_score integer
)
language sql
security definer
set search_path = ''
as $$
  with ind as (
    select * from public.get_individual_leaderboard(200)
  )
  select
    row_number() over (
      order by (coalesce(i.total_score, 0) + gm.guild_score) desc, gm.created_at asc
    ) as rank_position,
    gm.user_id,
    coalesce(i.display_name, '탐험가') as display_name,
    gm.sanctuary_tier,
    gm.sanctuary_stars,
    gm.is_grandmaster,
    (coalesce(i.total_score, 0) + gm.guild_score)::integer as member_score
  from public.portal_guild_memberships gm
  left join ind i on i.user_id = gm.user_id
  where gm.guild_key = target_guild
    and not exists (
      select 1 from public.withdrawn_users w where w.user_id = gm.user_id
    )
  order by member_score desc, gm.created_at asc
  limit greatest(1, least(coalesce(limit_count, 30), 100));
$$;

-- 6) 본인 길드 등록 (견습 자동 부여) RPC
create or replace function public.join_compaz_guild(target_guild text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;
  if target_guild not in ('infra', 'security', 'frontend', 'fullstack', 'data-ai') then
    raise exception 'Invalid guild key';
  end if;

  insert into public.portal_explorer_profiles (user_id, rank_code)
  values (uid, 'wanderer')
  on conflict (user_id) do nothing;

  insert into public.portal_guild_memberships (user_id, guild_key, sanctuary_tier)
  values (uid, target_guild, 'novice')
  on conflict (user_id, guild_key) do nothing;
end;
$$;

revoke all on function public.get_individual_leaderboard(integer) from public;
grant execute on function public.get_individual_leaderboard(integer) to authenticated;

revoke all on function public.get_guild_leaderboard() from public;
grant execute on function public.get_guild_leaderboard() to authenticated;

revoke all on function public.get_guild_member_leaderboard(text, integer) from public;
grant execute on function public.get_guild_member_leaderboard(text, integer) to authenticated;

revoke all on function public.join_compaz_guild(text) from public;
grant execute on function public.join_compaz_guild(text) to authenticated;
