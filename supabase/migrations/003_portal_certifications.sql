-- ============================================================================
-- compazplay Explorer's Study: Stage & Compazplay Offline Official Certifications
-- Non-breaking additive-only migration (no DROP, no modifications to edu tables)
-- ============================================================================

create table if not exists public.portal_certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  roadmap_id uuid references public.portal_roadmaps(id) on delete set null,
  realm_key text not null check (
    realm_key in ('git', 'network', 'sql', 'python', 'sweng', 'data', 'ml', 'agent')
  ),
  cert_tier text not null check (cert_tier in ('stage_verified', 'offline_official')),
  title text not null,
  serial_code text unique,
  capstone_title text,
  capstone_url text,
  evaluator_name text,
  evaluation_venue text,
  mentor_comment text,
  issued_at timestamptz not null default now(),
  issued_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_certifications_user_id
  on public.portal_certifications (user_id);

create index if not exists idx_portal_certifications_roadmap_id
  on public.portal_certifications (roadmap_id);

create index if not exists idx_portal_certifications_issued_by
  on public.portal_certifications (issued_by);

create index if not exists idx_portal_certifications_user_tier
  on public.portal_certifications (user_id, cert_tier);

create or replace function public.portal_certifications_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_certifications_updated_at'
  ) then
    create trigger trg_portal_certifications_updated_at
      before update on public.portal_certifications
      for each row execute function public.portal_certifications_touch_updated_at();
  end if;
end $$;

alter table public.portal_certifications enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_certifications'
      and policyname = 'portal_certifications_select_own_or_teacher'
  ) then
    create policy portal_certifications_select_own_or_teacher
      on public.portal_certifications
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
      and tablename = 'portal_certifications'
      and policyname = 'portal_certifications_insert_teacher'
  ) then
    create policy portal_certifications_insert_teacher
      on public.portal_certifications
      for insert
      to authenticated
      with check (public.is_teacher() or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_certifications'
      and policyname = 'portal_certifications_update_teacher'
  ) then
    create policy portal_certifications_update_teacher
      on public.portal_certifications
      for update
      to authenticated
      using (public.is_teacher() or public.is_admin())
      with check (public.is_teacher() or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_certifications'
      and policyname = 'portal_certifications_delete_admin'
  ) then
    create policy portal_certifications_delete_admin
      on public.portal_certifications
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end $$;
