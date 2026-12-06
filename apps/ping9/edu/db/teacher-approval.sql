-- 교사 승인 플로우 (E6.37) — schema.sql 위에 이어서 실행하는 증분 마이그레이션
-- 구성: admins(슈퍼 관리자) · approved_teachers(승인된 교사) · teacher_requests(신청)
-- 승인 후에만 classes/assignments를 만들 수 있게 정책을 강화한다.
--
-- 슈퍼 관리자 시드 (계정을 먼저 만든 뒤 이메일로 한 줄 실행):
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'networked@naver.com';

-- ── 테이블 ─────────────────────────────────────────────

-- 슈퍼 관리자 — 수동 시드로만 들어간다 (앱에서 넣는 경로 없음)
create table public.admins (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

-- 승인된 교사 — approve_teacher RPC만 넣는다
create table public.approved_teachers (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  granted_by uuid        references auth.users(id),
  granted_at timestamptz not null default now()
);

-- 교사 신청 — 학생이 넣고 관리자가 결정한다
create table public.teacher_requests (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  display_name text        not null default '',
  status       text        not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);

-- 한 사용자당 대기 중인 신청은 하나만
create unique index teacher_requests_one_pending on public.teacher_requests (user_id) where status = 'pending';

-- ── 역할 헬퍼 ──────────────────────────────────────────

create or replace function public.is_admin()
returns boolean
language sql security definer stable set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

-- 교사 권한 = 승인된 교사 또는 관리자 (관리자도 반을 만들 수 있다)
create or replace function public.is_teacher()
returns boolean
language sql security definer stable set search_path = public
as $$
  select public.is_admin()
      or exists (select 1 from public.approved_teachers where user_id = auth.uid());
$$;

-- ── RLS ────────────────────────────────────────────────

alter table public.admins             enable row level security;
alter table public.approved_teachers  enable row level security;
alter table public.teacher_requests   enable row level security;

create policy "admins read own" on public.admins
  for select using (auth.uid() = user_id);

create policy "approved_teachers read own" on public.approved_teachers
  for select using (auth.uid() = user_id);

create policy "teacher_requests own" on public.teacher_requests
  for select using (auth.uid() = user_id);
create policy "teacher_requests admin read" on public.teacher_requests
  for select using (public.is_admin());
-- 쓰기는 request_teacher RPC로만 — 직접 insert/update 정책 없음

-- ── RPC ────────────────────────────────────────────────

-- 교사 신청 — 본인 것만, 대기 중이면 중복 안 됨
create or replace function public.request_teacher()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if public.is_teacher() then return; end if;
  insert into public.teacher_requests (user_id, display_name)
  values (
    auth.uid(),
    coalesce(
      (select raw_user_meta_data ->> 'display_name' from auth.users where id = auth.uid()),
      ''
    )
  )
  on conflict do nothing;
end;
$$;

-- 대기 중인 신청 목록 — 관리자만
create or replace function public.pending_teacher_requests()
returns table(id uuid, user_id uuid, display_name text, created_at timestamptz)
language sql security definer stable set search_path = public
as $$
  select r.id, r.user_id, r.display_name, r.created_at
  from public.teacher_requests r
  where r.status = 'pending' and public.is_admin()
  order by r.created_at;
$$;

-- 승인 — approved_teachers에 넣고 auth 메타데이터의 role도 teacher로 바꾼다
create or replace function public.approve_teacher(req uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  target uuid;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select user_id into target from public.teacher_requests where id = req and status = 'pending';
  if target is null then raise exception 'no pending request'; end if;
  update public.teacher_requests set status = 'approved', decided_at = now() where id = req;
  insert into public.approved_teachers (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"teacher"}'::jsonb
  where id = target;
end;
$$;

-- 거절
create or replace function public.reject_teacher(req uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  update public.teacher_requests set status = 'rejected', decided_at = now() where id = req and status = 'pending';
end;
$$;

-- ── 교사 게이트 — 기존 정책을 is_teacher() 조건으로 교체 ──
-- schema.sql의 정책은 "teacher_id = 본인"만 봤다. 이제 승인된 교사만 쓸 수 있다.

drop policy if exists "classes teacher" on public.classes;
create policy "classes teacher" on public.classes
  for all using (auth.uid() = teacher_id and public.is_teacher())
  with check (auth.uid() = teacher_id and public.is_teacher());

drop policy if exists "members teacher" on public.class_members;
create policy "members teacher" on public.class_members
  for all using (
    public.is_teacher()
    and exists (select 1 from public.classes c where c.id = class_members.class_id and c.teacher_id = auth.uid())
  );

drop policy if exists "assignments teacher" on public.assignments;
create policy "assignments teacher" on public.assignments
  for all using (
    public.is_teacher()
    and exists (select 1 from public.classes c where c.id = assignments.class_id and c.teacher_id = auth.uid())
  );
