-- ============================================================================
-- 016_guild_hall_artisan_and_ranks_additive.sql
-- 스토리보드 03-guilds.md (6대 길드 · 견습/기능공/장인) 및
--           05-ranks.md (탐험 등급 5단계 · 초보 탐험가 증명서) 비파괴 마이그레이션
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 교육 테이블 및 기존 RPC/RLS 일절 무변경 (Additive-only)
-- ============================================================================

-- 1) 길드 소속 및 등급 (견습 / 기능공 / 장인)
--    기존 007 마이그레이션의 portal_guild_memberships가 이미 존재할 수 있으므로
--    신규 생성 후 ADD COLUMN IF NOT EXISTS 및 6대 길드 키 제약 확장을 함께 수행
create table if not exists public.portal_guild_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guild_key text not null check (guild_key in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai', 'data-ai')),
  rank text not null default 'apprentice' check (rank in ('apprentice', 'journeyman', 'artisan')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, guild_key)
);

alter table public.portal_guild_memberships
  add column if not exists rank text not null default 'apprentice'
    check (rank in ('apprentice', 'journeyman', 'artisan'));

alter table public.portal_guild_memberships
  add column if not exists joined_at timestamptz not null default now();

alter table public.portal_guild_memberships
  drop constraint if exists portal_guild_memberships_guild_key_check;

alter table public.portal_guild_memberships
  add constraint portal_guild_memberships_guild_key_check
    check (guild_key in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai', 'data-ai'));

create index if not exists idx_portal_guild_memberships_user_id
  on public.portal_guild_memberships (user_id);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_guild_memberships_updated_at'
  ) then
    create trigger trg_portal_guild_memberships_updated_at
      before update on public.portal_guild_memberships
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

-- 2) 길드 의뢰 수락 · 제출 · 완료 기록
create table if not exists public.portal_guild_quest_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guild_key text not null check (guild_key in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai')),
  quest_slug text not null,
  status text not null default 'accepted' check (status in ('accepted', 'submitted', 'completed')),
  submission_note text not null default '',
  evidence_url text not null default '',
  accepted_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, quest_slug)
);

create index if not exists idx_portal_guild_quest_submissions_user_id
  on public.portal_guild_quest_submissions (user_id);

create index if not exists idx_portal_guild_quest_submissions_user_guild
  on public.portal_guild_quest_submissions (user_id, guild_key);

-- 3) 장인 온라인 인증 시험 응시 기록
create table if not exists public.portal_artisan_exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guild_key text not null check (guild_key in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai')),
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions >= 0),
  passed boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  attempted_at timestamptz not null default now()
);

create index if not exists idx_portal_artisan_exam_attempts_user_id
  on public.portal_artisan_exam_attempts (user_id);

create index if not exists idx_portal_artisan_exam_attempts_user_guild
  on public.portal_artisan_exam_attempts (user_id, guild_key);

-- 4) 개인 탐험 등급 (나그네 → 여행자 → 탐험가 → 개척자 → 지도 제작자) 및 지구 탐사 증명서
create table if not exists public.portal_explorer_ranks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  explorer_rank text not null default 'wanderer' check (
    explorer_rank in ('wanderer', 'traveler', 'explorer', 'pioneer', 'cartographer')
  ),
  earth_completed_spots jsonb not null default '[]'::jsonb,
  earth_certificate_earned_at timestamptz,
  completed_guild_quests integer not null default 0,
  artisan_guilds_count integer not null default 0,
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_explorer_ranks_updated_at'
  ) then
    create trigger trg_portal_explorer_ranks_updated_at
      before update on public.portal_explorer_ranks
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

-- ============================================================================
-- 5) RLS 활성화 및 정책 (4개 테이블 모두 command별 단일 permissive 정책, TO authenticated)
-- ============================================================================
alter table public.portal_guild_memberships enable row level security;
alter table public.portal_guild_quest_submissions enable row level security;
alter table public.portal_artisan_exam_attempts enable row level security;
alter table public.portal_explorer_ranks enable row level security;

do $$
begin
  -- portal_guild_memberships
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_select_owner_or_staff'
  ) then
    create policy portal_guild_memberships_select_owner_or_staff
      on public.portal_guild_memberships
      for select
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_insert_owner_or_admin'
  ) then
    create policy portal_guild_memberships_insert_owner_or_admin
      on public.portal_guild_memberships
      for insert
      to authenticated
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_update_owner_or_admin'
  ) then
    create policy portal_guild_memberships_update_owner_or_admin
      on public.portal_guild_memberships
      for update
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
      )
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  -- portal_guild_quest_submissions
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_quest_submissions'
      and policyname = 'portal_guild_quest_submissions_select_owner_or_staff'
  ) then
    create policy portal_guild_quest_submissions_select_owner_or_staff
      on public.portal_guild_quest_submissions
      for select
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_quest_submissions'
      and policyname = 'portal_guild_quest_submissions_insert_owner_or_admin'
  ) then
    create policy portal_guild_quest_submissions_insert_owner_or_admin
      on public.portal_guild_quest_submissions
      for insert
      to authenticated
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_guild_quest_submissions'
      and policyname = 'portal_guild_quest_submissions_update_owner_or_admin'
  ) then
    create policy portal_guild_quest_submissions_update_owner_or_admin
      on public.portal_guild_quest_submissions
      for update
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
      )
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  -- portal_artisan_exam_attempts
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_artisan_exam_attempts'
      and policyname = 'portal_artisan_exam_attempts_select_owner_or_staff'
  ) then
    create policy portal_artisan_exam_attempts_select_owner_or_staff
      on public.portal_artisan_exam_attempts
      for select
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_artisan_exam_attempts'
      and policyname = 'portal_artisan_exam_attempts_insert_owner_or_admin'
  ) then
    create policy portal_artisan_exam_attempts_insert_owner_or_admin
      on public.portal_artisan_exam_attempts
      for insert
      to authenticated
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_artisan_exam_attempts'
      and policyname = 'portal_artisan_exam_attempts_update_owner_or_admin'
  ) then
    create policy portal_artisan_exam_attempts_update_owner_or_admin
      on public.portal_artisan_exam_attempts
      for update
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
      )
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  -- portal_explorer_ranks
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_explorer_ranks'
      and policyname = 'portal_explorer_ranks_select_owner_or_staff'
  ) then
    create policy portal_explorer_ranks_select_owner_or_staff
      on public.portal_explorer_ranks
      for select
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_explorer_ranks'
      and policyname = 'portal_explorer_ranks_insert_owner_or_admin'
  ) then
    create policy portal_explorer_ranks_insert_owner_or_admin
      on public.portal_explorer_ranks
      for insert
      to authenticated
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_explorer_ranks'
      and policyname = 'portal_explorer_ranks_update_owner_or_admin'
  ) then
    create policy portal_explorer_ranks_update_owner_or_admin
      on public.portal_explorer_ranks
      for update
      to authenticated
      using (
        (select auth.uid()) = user_id
        or public.is_admin()
      )
      with check (
        (select auth.uid()) = user_id
        or public.is_admin()
      );
  end if;
end
$$;

-- ============================================================================
-- 6) 안전 RPC 5종 (SECURITY DEFINER, set search_path = '')
-- ============================================================================

-- 6-1) 개인 탐험 등급 동기화 및 자동 재산정
create or replace function public.sync_explorer_rank(
  p_earth_spots jsonb default null,
  p_cert_earned boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_existing public.portal_explorer_ranks%rowtype;
  v_spots jsonb;
  v_spot_count integer := 0;
  v_cert_at timestamptz;
  v_completed_quests integer := 0;
  v_completed_guilds integer := 0;
  v_joined_guilds integer := 0;
  v_artisan_guilds integer := 0;
  v_computed_rank text := 'wanderer';
  v_existing_level integer := 1;
  v_computed_level integer := 1;
  v_final_rank text := 'wanderer';
  v_result public.portal_explorer_ranks%rowtype;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if p_earth_spots is not null and jsonb_typeof(p_earth_spots) <> 'array' then
    raise exception 'earth_completed_spots는 JSON 배열이어야 합니다.';
  end if;

  select *
    into v_existing
  from public.portal_explorer_ranks r
  where r.user_id = v_uid;

  v_spots := coalesce(p_earth_spots, v_existing.earth_completed_spots, '[]'::jsonb);
  if jsonb_typeof(v_spots) = 'array' then
    v_spot_count := jsonb_array_length(v_spots);
  else
    v_spots := '[]'::jsonb;
    v_spot_count := 0;
  end if;

  if coalesce(p_cert_earned, false) then
    v_cert_at := coalesce(v_existing.earth_certificate_earned_at, now());
  else
    v_cert_at := v_existing.earth_certificate_earned_at;
  end if;

  select
    count(*) filter (where q.status = 'completed')::integer,
    count(distinct q.guild_key) filter (where q.status = 'completed')::integer
    into v_completed_quests, v_completed_guilds
  from public.portal_guild_quest_submissions q
  where q.user_id = v_uid;

  select
    count(*)::integer,
    count(*) filter (where m.rank = 'artisan')::integer
    into v_joined_guilds, v_artisan_guilds
  from public.portal_guild_memberships m
  where m.user_id = v_uid;

  if v_artisan_guilds >= 6
     or (v_completed_guilds >= 6 and v_completed_quests >= 12 and v_cert_at is not null) then
    v_computed_rank := 'cartographer';
    v_computed_level := 5;
  elsif v_completed_guilds >= 3 or v_artisan_guilds >= 2 then
    v_computed_rank := 'pioneer';
    v_computed_level := 4;
  elsif v_completed_quests >= 1 or v_artisan_guilds >= 1 or v_joined_guilds >= 2 then
    v_computed_rank := 'explorer';
    v_computed_level := 3;
  elsif v_cert_at is not null or v_spot_count >= 4 or v_joined_guilds >= 1 then
    v_computed_rank := 'traveler';
    v_computed_level := 2;
  else
    v_computed_rank := 'wanderer';
    v_computed_level := 1;
  end if;

  v_existing_level := case coalesce(v_existing.explorer_rank, 'wanderer')
    when 'cartographer' then 5
    when 'pioneer' then 4
    when 'explorer' then 3
    when 'traveler' then 2
    else 1
  end;

  if v_existing_level > v_computed_level then
    v_final_rank := coalesce(v_existing.explorer_rank, 'wanderer');
  else
    v_final_rank := v_computed_rank;
  end if;

  insert into public.portal_explorer_ranks (
    user_id,
    explorer_rank,
    earth_completed_spots,
    earth_certificate_earned_at,
    completed_guild_quests,
    artisan_guilds_count,
    updated_at
  )
  values (
    v_uid,
    v_final_rank,
    v_spots,
    v_cert_at,
    v_completed_quests,
    v_artisan_guilds,
    now()
  )
  on conflict (user_id) do update
    set explorer_rank = excluded.explorer_rank,
        earth_completed_spots = excluded.earth_completed_spots,
        earth_certificate_earned_at = excluded.earth_certificate_earned_at,
        completed_guild_quests = excluded.completed_guild_quests,
        artisan_guilds_count = excluded.artisan_guilds_count,
        updated_at = now()
  returning * into v_result;

  return to_jsonb(v_result);
end;
$$;

revoke all on function public.sync_explorer_rank(jsonb, boolean) from public, anon;
grant execute on function public.sync_explorer_rank(jsonb, boolean) to authenticated;

-- 6-2) 길드 등록 (견습 자동 부여 + 탐험 등급 재산정)
create or replace function public.register_guild_membership(p_guild_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_guild_key text := lower(trim(coalesce(p_guild_key, '')));
  v_membership public.portal_guild_memberships%rowtype;
  v_rank_json jsonb;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_guild_key not in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai') then
    raise exception '유효하지 않은 길드 키입니다.';
  end if;

  insert into public.portal_guild_memberships (user_id, guild_key, rank, sanctuary_tier)
  values (v_uid, v_guild_key, 'apprentice', 'novice')
  on conflict (user_id, guild_key) do update
    set updated_at = now()
  returning * into v_membership;

  v_rank_json := public.sync_explorer_rank(null, false);

  return jsonb_build_object(
    'membership', to_jsonb(v_membership),
    'explorer_rank', v_rank_json
  );
end;
$$;

revoke all on function public.register_guild_membership(text) from public, anon;
grant execute on function public.register_guild_membership(text) to authenticated;

-- 6-3) 길드 의뢰 수락 · 제출 · 완료 (완료 시 견습 → 기능공 자동 승급 + 탐험 등급 재산정)
create or replace function public.upsert_guild_quest(
  p_guild_key text,
  p_quest_slug text,
  p_status text,
  p_submission_note text default '',
  p_evidence_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_guild_key text := lower(trim(coalesce(p_guild_key, '')));
  v_slug text := trim(coalesce(p_quest_slug, ''));
  v_status text := lower(trim(coalesce(p_status, 'accepted')));
  v_note text := coalesce(p_submission_note, '');
  v_url text := coalesce(p_evidence_url, '');
  v_quest public.portal_guild_quest_submissions%rowtype;
  v_membership public.portal_guild_memberships%rowtype;
  v_rank_json jsonb;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_guild_key not in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai') then
    raise exception '유효하지 않은 길드 키입니다.';
  end if;

  if v_slug = '' then
    raise exception '의뢰 식별자(quest_slug)가 필요합니다.';
  end if;

  if v_status not in ('accepted', 'submitted', 'completed') then
    raise exception '유효하지 않은 의뢰 상태입니다.';
  end if;

  -- 길드 미등록 시 자동 견습 등록
  insert into public.portal_guild_memberships (user_id, guild_key, rank, sanctuary_tier)
  values (v_uid, v_guild_key, 'apprentice', 'novice')
  on conflict (user_id, guild_key) do nothing;

  insert into public.portal_guild_quest_submissions (
    user_id,
    guild_key,
    quest_slug,
    status,
    submission_note,
    evidence_url,
    completed_at
  )
  values (
    v_uid,
    v_guild_key,
    v_slug,
    v_status,
    v_note,
    v_url,
    case when v_status = 'completed' then now() else null end
  )
  on conflict (user_id, quest_slug) do update
    set guild_key = excluded.guild_key,
        status = excluded.status,
        submission_note = excluded.submission_note,
        evidence_url = excluded.evidence_url,
        completed_at = case
          when excluded.status = 'completed'
            then coalesce(public.portal_guild_quest_submissions.completed_at, now())
          else public.portal_guild_quest_submissions.completed_at
        end
  returning * into v_quest;

  -- 의뢰 완료 시 해당 길드 등급이 견습(apprentice)이면 기능공(journeyman)으로 자동 승급
  if v_status = 'completed' then
    update public.portal_guild_memberships
       set rank = 'journeyman',
           sanctuary_tier = case when sanctuary_tier = 'novice' then 'member' else sanctuary_tier end,
           updated_at = now()
     where user_id = v_uid
       and guild_key = v_guild_key
       and rank = 'apprentice';
  end if;

  select *
    into v_membership
  from public.portal_guild_memberships m
  where m.user_id = v_uid
    and m.guild_key = v_guild_key;

  v_rank_json := public.sync_explorer_rank(null, false);

  return jsonb_build_object(
    'quest', to_jsonb(v_quest),
    'membership', to_jsonb(v_membership),
    'explorer_rank', v_rank_json
  );
end;
$$;

revoke all on function public.upsert_guild_quest(text, text, text, text, text) from public, anon;
grant execute on function public.upsert_guild_quest(text, text, text, text, text) to authenticated;

-- 6-4) 장인 온라인 인증 시험 제출 (합격 시 해당 길드 장인 자동 승급 + 탐험 등급 재산정)
create or replace function public.submit_artisan_exam(
  p_guild_key text,
  p_score integer,
  p_total integer,
  p_passed boolean,
  p_answers jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_guild_key text := lower(trim(coalesce(p_guild_key, '')));
  v_passed boolean := coalesce(p_passed, false);
  v_attempt public.portal_artisan_exam_attempts%rowtype;
  v_membership public.portal_guild_memberships%rowtype;
  v_rank_json jsonb;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_guild_key not in ('security', 'infra', 'frontend', 'fullstack', 'data', 'ai') then
    raise exception '유효하지 않은 길드 키입니다.';
  end if;

  if p_score is null or p_score < 0 or p_total is null or p_total < 0 then
    raise exception '유효하지 않은 시험 점수입니다.';
  end if;

  insert into public.portal_artisan_exam_attempts (
    user_id,
    guild_key,
    score,
    total_questions,
    passed,
    answers
  )
  values (
    v_uid,
    v_guild_key,
    p_score,
    p_total,
    v_passed,
    coalesce(p_answers, '{}'::jsonb)
  )
  returning * into v_attempt;

  if v_passed then
    insert into public.portal_guild_memberships (user_id, guild_key, rank, sanctuary_tier, certified_at)
    values (v_uid, v_guild_key, 'artisan', 'artisan', now())
    on conflict (user_id, guild_key) do update
      set rank = 'artisan',
          sanctuary_tier = case when public.portal_guild_memberships.sanctuary_tier = 'master' then 'master' else 'artisan' end,
          certified_at = coalesce(public.portal_guild_memberships.certified_at, now()),
          updated_at = now()
    returning * into v_membership;
  else
    select *
      into v_membership
    from public.portal_guild_memberships m
    where m.user_id = v_uid
      and m.guild_key = v_guild_key;
  end if;

  v_rank_json := public.sync_explorer_rank(null, false);

  return jsonb_build_object(
    'attempt', to_jsonb(v_attempt),
    'membership', case when v_membership.id is not null then to_jsonb(v_membership) else null end,
    'explorer_rank', v_rank_json
  );
end;
$$;

revoke all on function public.submit_artisan_exam(text, integer, integer, boolean, jsonb) from public, anon;
grant execute on function public.submit_artisan_exam(text, integer, integer, boolean, jsonb) to authenticated;

-- 6-5) 내 길드 전당 통합 상태 조회 (STABLE)
create or replace function public.get_my_guild_hall_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_rank_row jsonb := null;
  v_memberships jsonb := '[]'::jsonb;
  v_quests jsonb := '[]'::jsonb;
  v_exam_attempts jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return jsonb_build_object(
      'explorer_rank_row', null,
      'memberships', '[]'::jsonb,
      'quests', '[]'::jsonb,
      'exam_attempts', '[]'::jsonb
    );
  end if;

  select to_jsonb(r)
    into v_rank_row
  from public.portal_explorer_ranks r
  where r.user_id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(m) order by m.joined_at asc), '[]'::jsonb)
    into v_memberships
  from public.portal_guild_memberships m
  where m.user_id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(q) order by q.accepted_at desc), '[]'::jsonb)
    into v_quests
  from public.portal_guild_quest_submissions q
  where q.user_id = v_uid;

  select coalesce(jsonb_agg(to_jsonb(a) order by a.attempted_at desc), '[]'::jsonb)
    into v_exam_attempts
  from public.portal_artisan_exam_attempts a
  where a.user_id = v_uid;

  return jsonb_build_object(
    'explorer_rank_row', v_rank_row,
    'memberships', v_memberships,
    'quests', v_quests,
    'exam_attempts', v_exam_attempts
  );
end;
$$;

revoke all on function public.get_my_guild_hall_state() from public, anon;
grant execute on function public.get_my_guild_hall_state() to authenticated;
