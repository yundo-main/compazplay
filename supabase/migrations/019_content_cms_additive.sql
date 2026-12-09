-- ============================================================
-- 019_content_cms_additive.sql
-- CompaZ 7개 행성 · 16개 대륙 통합 콘텐츠 관리 시스템(CMS) DB 기반
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 총괄 관리자(public.is_admin()) 전용 쓰기
-- ============================================================

-- 1) CMS 콘텐츠 마스터 테이블 (초안 + 확정 배포본 병행 보관)
create table if not exists public.portal_content_items (
  id uuid primary key default gen_random_uuid(),
  realm_key text not null,
  unit_key text not null,
  content_type text not null
    check (content_type in ('slg_stage', 'deep_guide', 'practice_quest', 'realm_briefing')),
  title text not null,
  summary text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  draft_payload jsonb not null default '{}'::jsonb,
  published_payload jsonb,
  published_version integer not null default 0,
  sort_order integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  published_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (realm_key, unit_key, content_type)
);

create index if not exists idx_portal_content_items_realm_status_order
  on public.portal_content_items (realm_key, status, sort_order);

create index if not exists idx_portal_content_items_updated_by
  on public.portal_content_items (updated_by);

create index if not exists idx_portal_content_items_published_by
  on public.portal_content_items (published_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_content_items_updated_at'
  ) then
    create trigger trg_portal_content_items_updated_at
      before update on public.portal_content_items
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_content_items enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_items'
      and policyname = 'portal_content_items_select_published_anon'
  ) then
    create policy portal_content_items_select_published_anon
      on public.portal_content_items
      for select
      to anon
      using (status = 'published');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_items'
      and policyname = 'portal_content_items_select_authenticated'
  ) then
    create policy portal_content_items_select_authenticated
      on public.portal_content_items
      for select
      to authenticated
      using (status = 'published' or public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_items'
      and policyname = 'portal_content_items_insert_admin'
  ) then
    create policy portal_content_items_insert_admin
      on public.portal_content_items
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_items'
      and policyname = 'portal_content_items_update_admin'
  ) then
    create policy portal_content_items_update_admin
      on public.portal_content_items
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_items'
      and policyname = 'portal_content_items_delete_admin'
  ) then
    create policy portal_content_items_delete_admin
      on public.portal_content_items
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 2) CMS 콘텐츠 불변 배포 리비전 이력 테이블
create table if not exists public.portal_content_revisions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.portal_content_items(id) on delete cascade,
  version integer not null,
  payload jsonb not null,
  change_note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (item_id, version)
);

create index if not exists idx_portal_content_revisions_item_version
  on public.portal_content_revisions (item_id, version desc);

create index if not exists idx_portal_content_revisions_created_by
  on public.portal_content_revisions (created_by);

alter table public.portal_content_revisions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_revisions'
      and policyname = 'portal_content_revisions_select_admin'
  ) then
    create policy portal_content_revisions_select_admin
      on public.portal_content_revisions
      for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_revisions'
      and policyname = 'portal_content_revisions_insert_admin'
  ) then
    create policy portal_content_revisions_insert_admin
      on public.portal_content_revisions
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_revisions'
      and policyname = 'portal_content_revisions_update_admin'
  ) then
    create policy portal_content_revisions_update_admin
      on public.portal_content_revisions
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_content_revisions'
      and policyname = 'portal_content_revisions_delete_admin'
  ) then
    create policy portal_content_revisions_delete_admin
      on public.portal_content_revisions
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 3) 원자적 배포 RPC (총괄 관리자 전용)
create or replace function public.publish_portal_content_revision(
  p_item_id uuid,
  p_change_note text default null
)
returns public.portal_content_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_item public.portal_content_items;
  v_updated public.portal_content_items;
  v_max_rev integer := 0;
  v_next_version integer := 1;
begin
  if not public.is_admin() then
    raise exception 'forbidden: admin privileges required'
      using errcode = '42501';
  end if;

  select *
    into v_item
  from public.portal_content_items
  where id = p_item_id
  for update;

  if not found then
    raise exception 'portal_content_items row not found: %', p_item_id
      using errcode = 'P0002';
  end if;

  select coalesce(max(r.version), 0)
    into v_max_rev
  from public.portal_content_revisions r
  where r.item_id = p_item_id;

  v_next_version := greatest(coalesce(v_item.published_version, 0), v_max_rev) + 1;

  update public.portal_content_items
  set
    published_payload = draft_payload,
    published_version = v_next_version,
    status = 'published',
    published_by = v_uid,
    updated_by = v_uid,
    published_at = now(),
    updated_at = now()
  where id = p_item_id
  returning * into v_updated;

  insert into public.portal_content_revisions (
    item_id,
    version,
    payload,
    change_note,
    created_by
  ) values (
    p_item_id,
    v_next_version,
    v_updated.published_payload,
    nullif(btrim(coalesce(p_change_note, '')), ''),
    v_uid
  );

  return v_updated;
end;
$$;

grant execute on function public.publish_portal_content_revision(uuid, text) to authenticated;

-- 4) 아카데미 공용 배포 콘텐츠 조회 RPC (Fallback-First Read API)
create or replace function public.get_published_realm_contents(
  p_realm_key text
)
returns table (
  id uuid,
  realm_key text,
  unit_key text,
  content_type text,
  title text,
  summary text,
  published_payload jsonb,
  published_version integer,
  sort_order integer,
  published_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.realm_key,
    c.unit_key,
    c.content_type,
    c.title,
    c.summary,
    c.published_payload,
    c.published_version,
    c.sort_order,
    c.published_at,
    c.updated_at
  from public.portal_content_items c
  where c.realm_key = p_realm_key
    and c.status = 'published'
    and c.published_payload is not null
  order by c.sort_order asc, c.unit_key asc, c.content_type asc;
$$;

grant execute on function public.get_published_realm_contents(text) to anon, authenticated;
