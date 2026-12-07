-- 009_signup_approval_toggle_additive.sql
-- Global signup approval toggle & portal-wide access status RPCs (non-breaking, additive-only)

create table if not exists public.portal_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_settings_updated_by
  on public.portal_settings (updated_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_settings_updated_at'
  ) then
    create trigger trg_portal_settings_updated_at
      before update on public.portal_settings
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_settings enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_settings'
      and policyname = 'portal_settings_select_all'
  ) then
    create policy portal_settings_select_all
      on public.portal_settings
      for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_settings'
      and policyname = 'portal_settings_insert_admin'
  ) then
    create policy portal_settings_insert_admin
      on public.portal_settings
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_settings'
      and policyname = 'portal_settings_update_admin'
  ) then
    create policy portal_settings_update_admin
      on public.portal_settings
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;
end
$$;

insert into public.portal_settings (key, value)
values ('require_signup_approval', '{"enabled": false}'::jsonb)
on conflict (key) do nothing;

create or replace function public.get_signup_approval_required()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select (ps.value ->> 'enabled')::boolean
      from public.portal_settings ps
      where ps.key = 'require_signup_approval'
    ),
    false
  );
$$;

grant execute on function public.get_signup_approval_required() to anon, authenticated;

create or replace function public.set_signup_approval_required(enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if not public.is_admin() then
    raise exception 'Admin privileges required';
  end if;

  insert into public.portal_settings (key, value, updated_by, updated_at)
  values (
    'require_signup_approval',
    jsonb_build_object('enabled', enabled),
    actor,
    now()
  )
  on conflict (key) do update
    set value = excluded.value,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at;

  insert into public.portal_admin_audit_logs (actor_id, action, payload)
  values (
    actor,
    'toggle_signup_approval',
    jsonb_build_object('enabled', enabled)
  );

  return enabled;
end;
$$;

grant execute on function public.set_signup_approval_required(boolean) to authenticated;

create or replace function public.my_portal_access_status()
returns table (
  approval_required boolean,
  is_approved boolean,
  request_status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  req boolean := public.get_signup_approval_required();
  approved boolean := false;
  req_status text := null;
begin
  if uid is null then
    return query select req, false, null::text;
    return;
  end if;

  approved := (not req)
    or public.is_admin()
    or public.is_teacher()
    or public.is_approved_student();

  select sr.status::text
    into req_status
  from public.student_requests sr
  where sr.user_id = uid
  order by sr.created_at desc
  limit 1;

  return query select req, approved, req_status;
end;
$$;

grant execute on function public.my_portal_access_status() to authenticated;
