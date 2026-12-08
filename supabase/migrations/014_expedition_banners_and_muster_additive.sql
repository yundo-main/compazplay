-- ============================================================================
-- 014_expedition_banners_and_muster_additive.sql
-- 스토리보드 10-expeditions.md (원정대 · 집결소) 비파괴 마이그레이션
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 교육 테이블(classes, class_members, class_teachers 등) 및
--       기존 RPC/RLS 일절 무변경 (Non-breaking / Additive-only, DROP 금지)
-- ============================================================================

-- 1) 원정대(반) 깃발·모토·공동 목표 문장 프로필 테이블
create table if not exists public.portal_expedition_profiles (
  class_id uuid primary key references public.classes(id) on delete cascade,
  banner_color text not null default '#b8873c',
  banner_crest text not null default 'compass',
  motto text not null default '',
  earned_crests jsonb not null default '[]'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_expedition_profiles_updated_by
  on public.portal_expedition_profiles (updated_by);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_expedition_profiles_updated_at'
  ) then
    create trigger trg_portal_expedition_profiles_updated_at
      before update on public.portal_expedition_profiles
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

-- 2) RLS 활성화 및 정책 (단일 permissive 정책/command로 Advisor 경고 0건 유지)
alter table public.portal_expedition_profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_expedition_profiles'
      and policyname = 'portal_expedition_profiles_select_member_or_staff'
  ) then
    create policy portal_expedition_profiles_select_member_or_staff
      on public.portal_expedition_profiles
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1
          from public.class_teachers ct
          where ct.class_id = portal_expedition_profiles.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1
          from public.classes c
          where c.id = portal_expedition_profiles.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_expedition_profiles'
      and policyname = 'portal_expedition_profiles_insert_staff'
  ) then
    create policy portal_expedition_profiles_insert_staff
      on public.portal_expedition_profiles
      for insert
      to authenticated
      with check (
        public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_expedition_profiles'
      and policyname = 'portal_expedition_profiles_update_staff'
  ) then
    create policy portal_expedition_profiles_update_staff
      on public.portal_expedition_profiles
      for update
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
      )
      with check (
        public.is_admin()
        or public.is_teacher()
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_expedition_profiles'
      and policyname = 'portal_expedition_profiles_delete_staff'
  ) then
    create policy portal_expedition_profiles_delete_staff
      on public.portal_expedition_profiles
      for delete
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
      );
  end if;
end
$$;

-- 3) 집결 코드로 원정대 합류 RPC
create or replace function public.join_expedition_by_code(p_join_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text := lower(trim(coalesce(p_join_code, '')));
  v_class_id uuid;
  v_class_name text;
  v_join_code text;
  v_already_member boolean := false;
  v_display_name text;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_code = '' then
    raise exception '유효하지 않은 집결 코드입니다.';
  end if;

  select c.id, c.name, c.join_code
    into v_class_id, v_class_name, v_join_code
  from public.classes c
  where lower(trim(c.join_code)) = v_code
  limit 1;

  if v_class_id is null then
    raise exception '유효하지 않은 집결 코드입니다.';
  end if;

  select exists (
    select 1
    from public.class_members cm
    where cm.class_id = v_class_id
      and cm.user_id = v_uid
  ) into v_already_member;

  if not v_already_member then
    select coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      '탐험가'
    )
      into v_display_name
    from auth.users u
    where u.id = v_uid;

    insert into public.class_members (class_id, user_id, display_name)
    values (v_class_id, v_uid, coalesce(v_display_name, '탐험가'))
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'class_id', v_class_id,
    'class_name', v_class_name,
    'join_code', v_join_code,
    'already_member', v_already_member
  );
end;
$$;

revoke all on function public.join_expedition_by_code(text) from public, anon;
grant execute on function public.join_expedition_by_code(text) to authenticated;

-- 4) 내 소속 원정대 목록 조회 RPC (대원 + 원정대장 통합)
create or replace function public.get_my_expeditions()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_result jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    return '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'class_id', c.id,
        'class_name', c.name,
        'join_code', c.join_code,
        'banner_color', coalesce(ep.banner_color, '#b8873c'),
        'banner_crest', coalesce(ep.banner_crest, 'compass'),
        'motto', coalesce(ep.motto, ''),
        'earned_crests', coalesce(ep.earned_crests, '[]'::jsonb),
        'member_count', (
          select count(*)::integer
          from public.class_members cm_cnt
          where cm_cnt.class_id = c.id
        ),
        'role', case
          when c.teacher_id = v_uid
            or exists (
              select 1
              from public.class_teachers ct_role
              where ct_role.class_id = c.id
                and ct_role.user_id = v_uid
            )
          then 'leader'
          else 'member'
        end,
        'created_at', c.created_at
      )
      order by c.created_at desc, c.name asc
    ),
    '[]'::jsonb
  )
    into v_result
  from public.classes c
  left join public.portal_expedition_profiles ep
    on ep.class_id = c.id
  where c.teacher_id = v_uid
     or exists (
       select 1
       from public.class_teachers ct
       where ct.class_id = c.id
         and ct.user_id = v_uid
     )
     or exists (
       select 1
       from public.class_members cm
       where cm.class_id = c.id
         and cm.user_id = v_uid
     );

  return v_result;
end;
$$;

revoke all on function public.get_my_expeditions() from public, anon;
grant execute on function public.get_my_expeditions() to authenticated;
