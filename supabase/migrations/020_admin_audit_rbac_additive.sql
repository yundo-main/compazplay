-- ============================================================
-- 020_admin_audit_rbac_additive.sql
-- CompaZ 관리자 운영 감사 로그 + 3단계 RBAC 확장 DB 기반
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 총괄 관리자(public.is_admin()) 전용 쓰기
-- ============================================================

-- 1) 불변 관리자 운영 감사 로그 테이블 (007 기존 테이블과 비파괴 호환 확장)
create table if not exists public.portal_admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text not null default 'legacy',
  target_key text not null default '',
  summary text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 007 마이그레이션으로 선행 생성된 테이블에 신규 구조화 컬럼 비파괴 추가
alter table public.portal_admin_audit_logs add column if not exists actor_email text;
alter table public.portal_admin_audit_logs add column if not exists target_type text not null default 'legacy';
alter table public.portal_admin_audit_logs add column if not exists target_key text not null default '';
alter table public.portal_admin_audit_logs add column if not exists summary text;
alter table public.portal_admin_audit_logs add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists idx_portal_admin_audit_logs_created_at
  on public.portal_admin_audit_logs (created_at desc);

create index if not exists idx_portal_admin_audit_logs_action_created_at
  on public.portal_admin_audit_logs (action, created_at desc);

create index if not exists idx_portal_admin_audit_logs_target
  on public.portal_admin_audit_logs (target_type, target_key);

create index if not exists idx_portal_admin_audit_logs_actor_id
  on public.portal_admin_audit_logs (actor_id);

alter table public.portal_admin_audit_logs enable row level security;

-- 불변 감사 로그: SELECT/INSERT만 총괄 관리자 허용, UPDATE/DELETE 정책 미생성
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
      and policyname = 'portal_admin_audit_logs_insert_admin'
  ) then
    create policy portal_admin_audit_logs_insert_admin
      on public.portal_admin_audit_logs
      for insert
      to authenticated
      with check (public.is_admin());
  end if;
end
$$;

-- 2) 3단계 RBAC 관리자 역할 테이블 (기존 public.is_admin() 상위 확장)
create table if not exists public.portal_admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null
    check (role in ('super_admin', 'content_editor', 'instructor')),
  assigned_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_admin_roles_role
  on public.portal_admin_roles (role);

create index if not exists idx_portal_admin_roles_assigned_by
  on public.portal_admin_roles (assigned_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_admin_roles_updated_at'
  ) then
    create trigger trg_portal_admin_roles_updated_at
      before update on public.portal_admin_roles
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_admin_roles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_roles'
      and policyname = 'portal_admin_roles_select_self_or_admin'
  ) then
    create policy portal_admin_roles_select_self_or_admin
      on public.portal_admin_roles
      for select
      to authenticated
      using ((select auth.uid()) = user_id or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_roles'
      and policyname = 'portal_admin_roles_insert_admin'
  ) then
    create policy portal_admin_roles_insert_admin
      on public.portal_admin_roles
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_roles'
      and policyname = 'portal_admin_roles_update_admin'
  ) then
    create policy portal_admin_roles_update_admin
      on public.portal_admin_roles
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_admin_roles'
      and policyname = 'portal_admin_roles_delete_admin'
  ) then
    create policy portal_admin_roles_delete_admin
      on public.portal_admin_roles
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 3) 현재 로그인 사용자의 RBAC 역할 조회 RPC
create or replace function public.get_my_admin_role()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text;
begin
  if v_uid is null then
    return null;
  end if;

  select r.role
    into v_role
  from public.portal_admin_roles r
  where r.user_id = v_uid;

  if v_role is not null then
    return v_role;
  end if;

  if public.is_admin() then
    return 'super_admin';
  end if;

  return null;
end;
$$;

grant execute on function public.get_my_admin_role() to authenticated;
