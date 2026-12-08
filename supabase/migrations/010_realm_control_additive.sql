-- ============================================================
-- 010_realm_control_additive.sql
-- 통합 관리자 전 권역(16대 대륙·근교 답사·서브도메인 아카데미) 콘텐츠 중앙 통제
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: Non-breaking / Additive-only, 총괄 관리자(public.is_admin()) 전용 쓰기
-- ============================================================

-- 1) 권역 마스터 설정 오버라이드
create table if not exists public.portal_realm_configs (
  realm_key text primary key,
  status text not null default 'open'
    check (status in ('open', 'beta', 'locked', 'coming_soon', 'hidden')),
  access_policy text not null default 'all'
    check (access_policy in ('all', 'approved', 'class_only', 'admin_only')),
  display_name text,
  subtitle text,
  notice_banner text,
  direct_site_url text,
  open_at timestamptz,
  close_at timestamptz,
  sort_order integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_realm_configs_status
  on public.portal_realm_configs (status, sort_order);

create index if not exists idx_portal_realm_configs_updated_by
  on public.portal_realm_configs (updated_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_realm_configs_updated_at'
  ) then
    create trigger trg_portal_realm_configs_updated_at
      before update on public.portal_realm_configs
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_realm_configs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_configs' and policyname = 'portal_realm_configs_select_all'
  ) then
    create policy portal_realm_configs_select_all
      on public.portal_realm_configs
      for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_configs' and policyname = 'portal_realm_configs_insert_admin'
  ) then
    create policy portal_realm_configs_insert_admin
      on public.portal_realm_configs
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_configs' and policyname = 'portal_realm_configs_update_admin'
  ) then
    create policy portal_realm_configs_update_admin
      on public.portal_realm_configs
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_configs' and policyname = 'portal_realm_configs_delete_admin'
  ) then
    create policy portal_realm_configs_delete_admin
      on public.portal_realm_configs
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 2) 반(Class)별 권역 개방 매핑
create table if not exists public.portal_realm_class_access (
  realm_key text not null,
  class_id uuid not null references public.classes(id) on delete cascade,
  is_enabled boolean not null default true,
  open_at timestamptz,
  close_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (realm_key, class_id)
);

create index if not exists idx_portal_realm_class_access_class
  on public.portal_realm_class_access (class_id);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_realm_class_access_updated_at'
  ) then
    create trigger trg_portal_realm_class_access_updated_at
      before update on public.portal_realm_class_access
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_realm_class_access enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_class_access' and policyname = 'portal_realm_class_access_select_member_or_admin'
  ) then
    create policy portal_realm_class_access_select_member_or_admin
      on public.portal_realm_class_access
      for select
      to authenticated
      using (public.is_admin() or public.is_member_of(class_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_class_access' and policyname = 'portal_realm_class_access_insert_admin'
  ) then
    create policy portal_realm_class_access_insert_admin
      on public.portal_realm_class_access
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_class_access' and policyname = 'portal_realm_class_access_update_admin'
  ) then
    create policy portal_realm_class_access_update_admin
      on public.portal_realm_class_access
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_class_access' and policyname = 'portal_realm_class_access_delete_admin'
  ) then
    create policy portal_realm_class_access_delete_admin
      on public.portal_realm_class_access
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 3) 권역 내부 콘텐츠·챕터·미션 단위
create table if not exists public.portal_realm_units (
  id uuid primary key default gen_random_uuid(),
  realm_key text not null,
  unit_key text not null,
  unit_type text not null
    check (unit_type in ('spot', 'chapter', 'mission', 'quiz', 'guide')),
  title text not null,
  summary text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  access_policy text not null default 'inherit'
    check (access_policy in ('inherit', 'all', 'class_only', 'hidden')),
  payload jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (realm_key, unit_key)
);

create index if not exists idx_portal_realm_units_realm_order
  on public.portal_realm_units (realm_key, sort_order);

create index if not exists idx_portal_realm_units_updated_by
  on public.portal_realm_units (updated_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_realm_units_updated_at'
  ) then
    create trigger trg_portal_realm_units_updated_at
      before update on public.portal_realm_units
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_realm_units enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_units' and policyname = 'portal_realm_units_select_all'
  ) then
    create policy portal_realm_units_select_all
      on public.portal_realm_units
      for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_units' and policyname = 'portal_realm_units_insert_admin'
  ) then
    create policy portal_realm_units_insert_admin
      on public.portal_realm_units
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_units' and policyname = 'portal_realm_units_update_admin'
  ) then
    create policy portal_realm_units_update_admin
      on public.portal_realm_units
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_realm_units' and policyname = 'portal_realm_units_delete_admin'
  ) then
    create policy portal_realm_units_delete_admin
      on public.portal_realm_units
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 4) 반별 세부 콘텐츠 공개 제어
create table if not exists public.portal_unit_class_rules (
  unit_id uuid not null references public.portal_realm_units(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  is_visible boolean not null default true,
  due_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (unit_id, class_id)
);

create index if not exists idx_portal_unit_class_rules_class
  on public.portal_unit_class_rules (class_id);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_unit_class_rules_updated_at'
  ) then
    create trigger trg_portal_unit_class_rules_updated_at
      before update on public.portal_unit_class_rules
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

alter table public.portal_unit_class_rules enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_unit_class_rules' and policyname = 'portal_unit_class_rules_select_member_or_admin'
  ) then
    create policy portal_unit_class_rules_select_member_or_admin
      on public.portal_unit_class_rules
      for select
      to authenticated
      using (public.is_admin() or public.is_member_of(class_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_unit_class_rules' and policyname = 'portal_unit_class_rules_insert_admin'
  ) then
    create policy portal_unit_class_rules_insert_admin
      on public.portal_unit_class_rules
      for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_unit_class_rules' and policyname = 'portal_unit_class_rules_update_admin'
  ) then
    create policy portal_unit_class_rules_update_admin
      on public.portal_unit_class_rules
      for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_unit_class_rules' and policyname = 'portal_unit_class_rules_delete_admin'
  ) then
    create policy portal_unit_class_rules_delete_admin
      on public.portal_unit_class_rules
      for delete
      to authenticated
      using (public.is_admin());
  end if;
end
$$;

-- 5) 공용 매니페스트 조회 RPC (포털 SSR + 서브도메인 앱 API 공용)
create or replace function public.get_effective_realm_manifest(
  target_realm text default null,
  simulate_user boolean default false
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  is_adm boolean := (not simulate_user) and public.is_admin();
  is_appr boolean := false;
  user_classes uuid[] := '{}'::uuid[];
  realms_json jsonb := '[]'::jsonb;
  units_json jsonb := '[]'::jsonb;
begin
  if uid is not null then
    is_appr := is_adm or public.is_teacher() or public.is_approved_student();
    select coalesce(array_agg(cm.class_id), '{}'::uuid[])
      into user_classes
    from public.class_members cm
    where cm.user_id = uid;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'realm_key', rc.realm_key,
      'status', rc.status,
      'access_policy', rc.access_policy,
      'display_name', rc.display_name,
      'subtitle', rc.subtitle,
      'notice_banner', rc.notice_banner,
      'direct_site_url', rc.direct_site_url,
      'open_at', rc.open_at,
      'close_at', rc.close_at,
      'sort_order', rc.sort_order,
      'effective_accessible', (
        is_adm
        or (
          rc.status in ('open', 'beta')
          and (rc.open_at is null or rc.open_at <= now())
          and (rc.close_at is null or rc.close_at >= now())
          and (
            rc.access_policy = 'all'
            or (rc.access_policy = 'approved' and is_appr)
            or (
              rc.access_policy = 'class_only'
              and exists (
                select 1
                from public.portal_realm_class_access rca
                where rca.realm_key = rc.realm_key
                  and rca.is_enabled = true
                  and rca.class_id = any(user_classes)
                  and (rca.open_at is null or rca.open_at <= now())
                  and (rca.close_at is null or rca.close_at >= now())
              )
            )
          )
        )
      )
    ) order by rc.sort_order, rc.realm_key
  ), '[]'::jsonb)
  into realms_json
  from public.portal_realm_configs rc
  where target_realm is null or rc.realm_key = target_realm;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', u.id,
      'realm_key', u.realm_key,
      'unit_key', u.unit_key,
      'unit_type', u.unit_type,
      'title', u.title,
      'summary', u.summary,
      'sort_order', u.sort_order,
      'is_visible', u.is_visible,
      'access_policy', u.access_policy,
      'payload', u.payload,
      'effective_visible', (
        is_adm
        or (
          u.is_visible = true
          and u.access_policy <> 'hidden'
          and (
            u.access_policy in ('inherit', 'all')
            or (
              u.access_policy = 'class_only'
              and exists (
                select 1
                from public.portal_unit_class_rules ucr
                where ucr.unit_id = u.id
                  and ucr.is_visible = true
                  and ucr.class_id = any(user_classes)
              )
            )
          )
        )
      )
    ) order by u.realm_key, u.sort_order, u.unit_key
  ), '[]'::jsonb)
  into units_json
  from public.portal_realm_units u
  where target_realm is null or u.realm_key = target_realm;

  return jsonb_build_object(
    'is_admin', is_adm,
    'realms', realms_json,
    'units', units_json
  );
end;
$$;

grant execute on function public.get_effective_realm_manifest(text, boolean) to anon, authenticated;
