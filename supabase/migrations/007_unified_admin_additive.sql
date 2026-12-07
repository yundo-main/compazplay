-- ============================================================================
-- compazplay Unified Admin & Storyboard Guild/Rank Additive Migration (007)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 교육 테이블 및 portal_* (001~006) 일절 무변경 (DROP 금지)
--       신규 portal_guild_memberships, portal_explorer_profiles,
--       portal_admin_audit_logs + 커버링 인덱스 + RLS + updated_at 트리거 추가
-- ============================================================================

-- 0) 공통 updated_at 트리거 함수 (search_path 고정)
create or replace function public.portal_unified_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 1) 길드 소속 및 생츄어리 인증 등급 (5대 길드 · 4단계 인증)
create table if not exists public.portal_guild_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  guild_key text not null check (
    guild_key in ('infra', 'security', 'frontend', 'fullstack', 'data-ai')
  ),
  sanctuary_tier text not null default 'novice' check (
    sanctuary_tier in ('novice', 'member', 'artisan', 'master')
  ),
  class_id uuid references public.classes(id) on delete set null,
  evaluated_by uuid references auth.users(id) on delete set null,
  evaluation_note text,
  certified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, guild_key)
);

create index if not exists idx_portal_guild_memberships_user
  on public.portal_guild_memberships (user_id);

create index if not exists idx_portal_guild_memberships_guild_tier
  on public.portal_guild_memberships (guild_key, sanctuary_tier);

create index if not exists idx_portal_guild_memberships_class
  on public.portal_guild_memberships (class_id)
  where class_id is not null;

create index if not exists idx_portal_guild_memberships_evaluator
  on public.portal_guild_memberships (evaluated_by)
  where evaluated_by is not null;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_guild_memberships_updated_at'
  ) then
    create trigger trg_portal_guild_memberships_updated_at
      before update on public.portal_guild_memberships
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end $$;

alter table public.portal_guild_memberships enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_select_own_or_staff'
  ) then
    create policy portal_guild_memberships_select_own_or_staff
      on public.portal_guild_memberships
      for select
      to authenticated
      using (
        user_id = (select auth.uid())
        or public.is_teacher()
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_insert_own_or_staff'
  ) then
    create policy portal_guild_memberships_insert_own_or_staff
      on public.portal_guild_memberships
      for insert
      to authenticated
      with check (
        (user_id = (select auth.uid()) and sanctuary_tier = 'novice')
        or public.is_teacher()
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_guild_memberships'
      and policyname = 'portal_guild_memberships_update_staff'
  ) then
    create policy portal_guild_memberships_update_staff
      on public.portal_guild_memberships
      for update
      to authenticated
      using (
        public.is_teacher()
        or public.is_admin()
      )
      with check (
        public.is_teacher()
        or public.is_admin()
      );
  end if;
end $$;

-- 2) 탐험가 개인 프로필 (탐험 등급 5단계 · 나침반/근교 답사 동기화)
create table if not exists public.portal_explorer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  exploration_rank text not null default 'apprentice' check (
    exploration_rank in ('apprentice', 'scout', 'navigator', 'captain', 'admiral')
  ),
  compass_received_at timestamptz,
  nearfield_completed_count integer not null default 0 check (nearfield_completed_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_explorer_profiles_updated_at'
  ) then
    create trigger trg_portal_explorer_profiles_updated_at
      before update on public.portal_explorer_profiles
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end $$;

alter table public.portal_explorer_profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_explorer_profiles'
      and policyname = 'portal_explorer_profiles_select_own_or_staff'
  ) then
    create policy portal_explorer_profiles_select_own_or_staff
      on public.portal_explorer_profiles
      for select
      to authenticated
      using (
        user_id = (select auth.uid())
        or public.is_teacher()
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_explorer_profiles'
      and policyname = 'portal_explorer_profiles_insert_own_or_staff'
  ) then
    create policy portal_explorer_profiles_insert_own_or_staff
      on public.portal_explorer_profiles
      for insert
      to authenticated
      with check (
        user_id = (select auth.uid())
        or public.is_teacher()
        or public.is_admin()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_explorer_profiles'
      and policyname = 'portal_explorer_profiles_update_own_or_staff'
  ) then
    create policy portal_explorer_profiles_update_own_or_staff
      on public.portal_explorer_profiles
      for update
      to authenticated
      using (
        user_id = (select auth.uid())
        or public.is_teacher()
        or public.is_admin()
      )
      with check (
        user_id = (select auth.uid())
        or public.is_teacher()
        or public.is_admin()
      );
  end if;
end $$;

-- 3) 통합 관리자 감사 로그
create table if not exists public.portal_admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  target_class_id uuid references public.classes(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_admin_audit_logs_created
  on public.portal_admin_audit_logs (created_at desc);

create index if not exists idx_portal_admin_audit_logs_actor
  on public.portal_admin_audit_logs (actor_id);

create index if not exists idx_portal_admin_audit_logs_target_user
  on public.portal_admin_audit_logs (target_user_id)
  where target_user_id is not null;

create index if not exists idx_portal_admin_audit_logs_target_class
  on public.portal_admin_audit_logs (target_class_id)
  where target_class_id is not null;

alter table public.portal_admin_audit_logs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_audit_logs'
      and policyname = 'portal_admin_audit_logs_select_admin'
  ) then
    create policy portal_admin_audit_logs_select_admin
      on public.portal_admin_audit_logs
      for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_audit_logs'
      and policyname = 'portal_admin_audit_logs_insert_staff'
  ) then
    create policy portal_admin_audit_logs_insert_staff
      on public.portal_admin_audit_logs
      for insert
      to authenticated
      with check (
        actor_id = (select auth.uid())
        and (public.is_admin() or public.is_teacher())
      );
  end if;
end $$;
