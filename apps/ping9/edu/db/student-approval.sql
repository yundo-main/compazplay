-- 학생 승인 플로우 (E6.38) — teacher-approval.sql 위에 이어서 실행하는 증분 마이그레이션
-- 구성: approved_students(승인된 학생) · student_requests(신청)
-- 승인은 교사(is_teacher() — 승인된 교사 + 관리자)가 한다.
-- 미승인 학생은 로그인은 되지만 진도 저장·채점 기록·반 참가가 DB에서 막힌다.

-- ── 테이블 ─────────────────────────────────────────────

create table public.approved_students (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  granted_by uuid        references auth.users(id),
  granted_at timestamptz not null default now()
);

create table public.student_requests (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  display_name text        not null default '',
  status       text        not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);

create unique index student_requests_one_pending on public.student_requests (user_id) where status = 'pending';

-- ── 역할 헬퍼 ──────────────────────────────────────────

-- 승인된 사용자 = 승인된 학생 또는 교사/관리자 (교사는 학생 기능도 다 쓴다)
create or replace function public.is_approved_student()
returns boolean
language sql security definer stable set search_path = public
as $$
  select public.is_teacher()
      or exists (select 1 from public.approved_students where user_id = auth.uid());
$$;

-- ── RLS ────────────────────────────────────────────────

alter table public.approved_students enable row level security;
alter table public.student_requests  enable row level security;

create policy "approved_students read own" on public.approved_students
  for select using (auth.uid() = user_id);

create policy "student_requests own" on public.student_requests
  for select using (auth.uid() = user_id);
create policy "student_requests teacher read" on public.student_requests
  for select using (public.is_teacher());

-- ── RPC ────────────────────────────────────────────────

-- 학생 신청 — 본인 것만, 이미 승인됐거나 교사면 무시
create or replace function public.request_student()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if public.is_approved_student() then return; end if;
  insert into public.student_requests (user_id, display_name)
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

-- 대기 중인 학생 신청 — 교사·관리자만
create or replace function public.pending_student_requests()
returns table(id uuid, user_id uuid, display_name text, created_at timestamptz)
language sql security definer stable set search_path = public
as $$
  select r.id, r.user_id, r.display_name, r.created_at
  from public.student_requests r
  where r.status = 'pending' and public.is_teacher()
  order by r.created_at;
$$;

-- 학생 승인
create or replace function public.approve_student(req uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  target uuid;
begin
  if not public.is_teacher() then raise exception 'not teacher'; end if;
  select user_id into target from public.student_requests where id = req and status = 'pending';
  if target is null then raise exception 'no pending request'; end if;
  update public.student_requests set status = 'approved', decided_at = now() where id = req;
  insert into public.approved_students (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
end;
$$;

-- 학생 거절
create or replace function public.reject_student(req uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_teacher() then raise exception 'not teacher'; end if;
  update public.student_requests set status = 'rejected', decided_at = now() where id = req and status = 'pending';
end;
$$;

-- ── 미승인 게이트 — 진도·시도 기록·반 참가를 승인제로 ──

-- 진도: 본인 행이어도 승인된 학생만 쓸 수 있다
drop policy if exists "progress own" on public.progress;
create policy "progress own" on public.progress
  for all using (auth.uid() = user_id and public.is_approved_student())
  with check (auth.uid() = user_id and public.is_approved_student());

-- 채점 시도 기록도 마찬가지
drop policy if exists "attempts own" on public.attempts;
create policy "attempts own" on public.attempts
  for all using (auth.uid() = user_id and public.is_approved_student())
  with check (auth.uid() = user_id and public.is_approved_student());

-- 멤버십 직접 삽입을 막는다 — 참가는 join_class RPC로만 (미승인 우회 차단)
drop policy if exists "members own" on public.class_members;
create policy "members own read" on public.class_members
  for select using (auth.uid() = user_id);

-- 반 참가 RPC: 미승인 학생은 못 들어간다
drop function if exists public.join_class(text);
create or replace function public.join_class(code text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  cls_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not public.is_approved_student() then raise exception 'not approved'; end if;
  select id into cls_id from public.classes where join_code = code;
  if cls_id is null then raise exception 'invalid join code'; end if;
  insert into public.class_members (class_id, user_id, display_name)
  values (
    cls_id,
    auth.uid(),
    coalesce(
      (select raw_user_meta_data ->> 'display_name' from auth.users where id = auth.uid()),
      '학생'
    )
  )
  on conflict do nothing;
end;
$$;
