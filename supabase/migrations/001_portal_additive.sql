-- ============================================================
-- compazplay Portal — Non-breaking Additive Migration (001)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 테이블·컬럼·데이터·RLS·RPC 일절 무변경
--       기존 public.is_admin(), public.classes, public.is_member_of(),
--       public.teaches()를 그대로 재활용하고 portal_* 3개 테이블만 추가
-- ============================================================

-- 1) 연결할 교육 사이트 마스터
create table if not exists public.portal_sites (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  url text not null,
  category text not null default 'course'
    check (category in ('course', 'lab', 'docs', 'tool')),
  badge text,
  visibility text not null default 'authenticated'
    check (visibility in ('public', 'authenticated', 'restricted')),
  auth_mode text not null default 'supabase_sso'
    check (auth_mode in ('link', 'supabase_sso')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_sites_active_order
  on public.portal_sites (is_active, sort_order, created_at);

alter table public.portal_sites enable row level security;

-- 2) 제한형(restricted) 사이트 접근 권한 매핑
--    기존 public.classes(id) 또는 개별 auth.users(id)에 연결
create table if not exists public.portal_site_access (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.portal_sites(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint portal_site_access_target_chk check (
    user_id is not null or class_id is not null
  )
);

create index if not exists idx_portal_site_access_site
  on public.portal_site_access (site_id);

create index if not exists idx_portal_site_access_user
  on public.portal_site_access (user_id, site_id)
  where user_id is not null;

create index if not exists idx_portal_site_access_class
  on public.portal_site_access (class_id, site_id)
  where class_id is not null;

alter table public.portal_site_access enable row level security;

-- 3) 교육 사이트 접속 로그 (/go/[slug] 경유 시 기록)
create table if not exists public.portal_access_logs (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  site_id uuid not null references public.portal_sites(id) on delete cascade,
  accessed_at timestamptz not null default now()
);

create index if not exists idx_portal_access_logs_site_time
  on public.portal_access_logs (site_id, accessed_at desc);

create index if not exists idx_portal_access_logs_user
  on public.portal_access_logs (user_id)
  where user_id is not null;

alter table public.portal_access_logs enable row level security;

-- ============================================================
-- RLS 정책 (기존 public.is_admin / is_member_of / teaches 연동)
-- ============================================================

-- portal_sites: 비로그인(anon)은 active + public 사이트만 조회
drop policy if exists "portal_sites_select_anon" on public.portal_sites;
create policy "portal_sites_select_anon"
  on public.portal_sites
  for select
  to anon
  using (is_active = true and visibility = 'public');

-- portal_sites: 로그인 회원(authenticated)은 권한 있는 사이트만 조회, 관리자는 전체 조회
drop policy if exists "portal_sites_select_authenticated" on public.portal_sites;
create policy "portal_sites_select_authenticated"
  on public.portal_sites
  for select
  to authenticated
  using (
    public.is_admin()
    or (
      is_active = true
      and (
        visibility in ('public', 'authenticated')
        or (
          visibility = 'restricted'
          and exists (
            select 1
            from public.portal_site_access a
            where a.site_id = portal_sites.id
              and (a.expires_at is null or a.expires_at > now())
              and (
                a.user_id = (select auth.uid())
                or (
                  a.class_id is not null
                  and (
                    public.is_member_of(a.class_id)
                    or public.teaches(a.class_id)
                  )
                )
              )
          )
        )
      )
    )
  );

-- portal_sites: 쓰기(INSERT/UPDATE/DELETE)는 기존 관리자(public.is_admin())만 허용
drop policy if exists "portal_sites_insert_admin" on public.portal_sites;
create policy "portal_sites_insert_admin"
  on public.portal_sites
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "portal_sites_update_admin" on public.portal_sites;
create policy "portal_sites_update_admin"
  on public.portal_sites
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "portal_sites_delete_admin" on public.portal_sites;
create policy "portal_sites_delete_admin"
  on public.portal_sites
  for delete
  to authenticated
  using (public.is_admin());

-- portal_site_access: 본인/소속 클래스 매핑 또는 관리자만 조회, 관리는 관리자 전용
drop policy if exists "portal_site_access_select_authorized" on public.portal_site_access;
create policy "portal_site_access_select_authorized"
  on public.portal_site_access
  for select
  to authenticated
  using (
    public.is_admin()
    or user_id = (select auth.uid())
    or (
      class_id is not null
      and (public.is_member_of(class_id) or public.teaches(class_id))
    )
  );

drop policy if exists "portal_site_access_insert_admin" on public.portal_site_access;
create policy "portal_site_access_insert_admin"
  on public.portal_site_access
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "portal_site_access_update_admin" on public.portal_site_access;
create policy "portal_site_access_update_admin"
  on public.portal_site_access
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "portal_site_access_delete_admin" on public.portal_site_access;
create policy "portal_site_access_delete_admin"
  on public.portal_site_access
  for delete
  to authenticated
  using (public.is_admin());

-- portal_access_logs: 본인 로그만 INSERT, 조회는 관리자 전용
drop policy if exists "portal_access_logs_insert_self" on public.portal_access_logs;
create policy "portal_access_logs_insert_self"
  on public.portal_access_logs
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "portal_access_logs_select_admin" on public.portal_access_logs;
create policy "portal_access_logs_select_admin"
  on public.portal_access_logs
  for select
  to authenticated
  using (public.is_admin());

-- updated_at 자동 갱신 트리거 (고정 search_path 적용)
create or replace function public.portal_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_portal_sites_updated_at on public.portal_sites;
create trigger trg_portal_sites_updated_at
  before update on public.portal_sites
  for each row
  execute function public.portal_set_updated_at();

-- ============================================================
-- 초기 시드 데이터: Ping9 Edu 활성
-- ============================================================
insert into public.portal_sites (slug, title, description, url, category, badge, visibility, auth_mode, sort_order, is_active)
values
  (
    'ping9-edu',
    'Ping9 Edu',
    '통합 회원 계정으로 연결되는 메인 교육 사이트입니다. 실습, 클래스 참여, 리더보드와 학습 콘텐츠를 이용하세요.',
    'https://ping9.compazplay.com',
    'course',
    'MAIN',
    'authenticated',
    'supabase_sso',
    10,
    true
  )
on conflict (slug) do nothing;
