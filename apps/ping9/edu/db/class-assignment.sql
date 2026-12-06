-- 반 배정제 + 관리 확장 (E6.39) — student-approval.sql 위에 이어서 실행하는 증분 마이그레이션
--
-- 권한 모델:
--   관리자 — 모든 반을 만든다(교사는 반 생성 불가), 모든 반의 교사 권한 + 교사 승인
--   교사   — 관리자가 배정한 반만 다룬다: 멤버·과제·진도 관리, 반 이름 변경,
--            학생 진도 초기화·반에서 제거
--
-- 구성: class_teachers(반→교사 배정) · teaches(cls) 헬퍼 · 정책 교체 · 배정 RPC

-- ── 배정 테이블 ────────────────────────────────────────

create table if not exists public.class_teachers (
  class_id   uuid        not null references public.classes(id) on delete cascade,
  user_id    uuid        not null references auth.users(id) on delete cascade,
  granted_by uuid        references auth.users(id),
  granted_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

alter table public.class_teachers enable row level security;

-- 관리자는 전부, 교사는 본인 배정 행만 읽는다 — 쓰기는 assign RPC로만
drop policy if exists "class_teachers read" on public.class_teachers;
create policy "class_teachers read" on public.class_teachers
  for select using (public.is_admin() or auth.uid() = user_id);

-- ── 배정 헬퍼 ──────────────────────────────────────────

-- 이 반을 다룰 수 있는가 — 관리자이거나 배정된 교사
create or replace function public.teaches(cls uuid)
returns boolean
language sql security definer stable set search_path = public
as $$
  select public.is_admin()
      or (public.is_teacher() and exists (
           select 1 from public.class_teachers ct
           where ct.class_id = cls and ct.user_id = auth.uid()));
$$;

-- ── 정책 교체 — teacher_id = 본인 → teaches(cls) ──

-- classes: 생성·삭제는 관리자만, 배정 교사는 읽기·이름 변경까지
drop policy if exists "classes teacher" on public.classes;
drop policy if exists "classes admin" on public.classes;
drop policy if exists "classes teacher read" on public.classes;
drop policy if exists "classes teacher update" on public.classes;
create policy "classes admin" on public.classes
  for all using (public.is_admin()) with check (public.is_admin());
create policy "classes teacher read" on public.classes
  for select using (public.teaches(id));
create policy "classes teacher update" on public.classes
  for update using (public.teaches(id)) with check (public.teaches(id));

drop policy if exists "members teacher" on public.class_members;
create policy "members teacher" on public.class_members
  for all using (public.teaches(class_id));

drop policy if exists "assignments teacher" on public.assignments;
create policy "assignments teacher" on public.assignments
  for all using (public.teaches(class_id));

-- 진도·시도: 배정 반 멤버의 행을 읽고(진도표·막힘 분석) 지운다(진도 초기화)
drop policy if exists "progress teacher read" on public.progress;
create policy "progress teacher read" on public.progress
  for select using (
    exists (select 1 from public.class_members m
            where m.user_id = progress.user_id and public.teaches(m.class_id)));
drop policy if exists "progress teacher delete" on public.progress;
create policy "progress teacher delete" on public.progress
  for delete using (
    exists (select 1 from public.class_members m
            where m.user_id = progress.user_id and public.teaches(m.class_id)));

drop policy if exists "attempts teacher read" on public.attempts;
create policy "attempts teacher read" on public.attempts
  for select using (
    exists (select 1 from public.class_members m
            where m.user_id = attempts.user_id and public.teaches(m.class_id)));

-- 랭킹 RPC: 반 멤버·배정 교사·관리자만
create or replace function public.class_leaderboard(cls uuid)
returns table(user_id uuid, display_name text, passed_count bigint)
language sql
security definer
stable
set search_path = public
as $$
  select
    m.user_id,
    m.display_name,
    count(p.lesson_id) as passed_count
  from public.class_members m
  left join public.progress p on p.user_id = m.user_id
  where m.class_id = cls
    and (
      public.teaches(cls)
      or exists (
        select 1 from public.class_members me
        where me.class_id = cls and me.user_id = auth.uid()
      )
    )
  group by m.user_id, m.display_name
  order by passed_count desc, m.display_name;
$$;

-- ── 배정 RPC — 관리자 전용 ─────────────────────────────

-- 승인된 교사 + 관리자 목록 — 배정 드롭다운용
create or replace function public.list_teachers()
returns table(user_id uuid, display_name text)
language sql security definer stable set search_path = public
as $$
  select t.user_id, coalesce(u.raw_user_meta_data ->> 'display_name', '교사')
  from public.approved_teachers t join auth.users u on u.id = t.user_id
  where public.is_admin()
  union all
  select a.user_id, coalesce(u.raw_user_meta_data ->> 'display_name', '관리자')
  from public.admins a join auth.users u on u.id = a.user_id
  where public.is_admin()
  order by 2;
$$;

-- 반의 배정 교사 목록 — 관리자·배정 교사만
create or replace function public.class_teachers_list(cls uuid)
returns table(user_id uuid, display_name text)
language sql security definer stable set search_path = public
as $$
  select ct.user_id, coalesce(u.raw_user_meta_data ->> 'display_name', '교사')
  from public.class_teachers ct join auth.users u on u.id = ct.user_id
  where ct.class_id = cls and public.teaches(cls)
  order by 2;
$$;

-- 배정 — 대상은 승인된 교사나 관리자여야 한다
create or replace function public.assign_teacher(cls uuid, teacher uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if not exists (select 1 from public.approved_teachers where user_id = teacher)
     and not exists (select 1 from public.admins where user_id = teacher)
  then raise exception 'not a teacher'; end if;
  insert into public.class_teachers (class_id, user_id, granted_by)
  values (cls, teacher, auth.uid()) on conflict do nothing;
end;
$$;

-- 배정 해제
create or replace function public.unassign_teacher(cls uuid, teacher uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  delete from public.class_teachers where class_id = cls and user_id = teacher;
end;
$$;

-- ── 신청 목록에 이메일 표시 + 이름 폴백 ──────────────────
-- 소셜 로그인 가입자는 display_name이 비어 있을 수 있어 이메일로도 구분하게 한다.

create or replace function public.request_student()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if public.is_approved_student() then return; end if;
  -- 교사 신청이 대기 중이면 학생 신청은 넣지 않는다 — 교사 승인이 학생 권한도 준다 (E6.39)
  if exists (select 1 from public.teacher_requests where user_id = auth.uid() and status = 'pending') then return; end if;
  insert into public.student_requests (user_id, display_name)
  select auth.uid(),
         coalesce(
           u.raw_user_meta_data ->> 'display_name',
           u.raw_user_meta_data ->> 'full_name',
           split_part(u.email, '@', 1))
  from auth.users u where u.id = auth.uid()
  on conflict do nothing;
end;
$$;

create or replace function public.request_teacher()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if public.is_teacher() then return; end if;
  insert into public.teacher_requests (user_id, display_name)
  select auth.uid(),
         coalesce(
           u.raw_user_meta_data ->> 'display_name',
           u.raw_user_meta_data ->> 'full_name',
           split_part(u.email, '@', 1))
  from auth.users u where u.id = auth.uid()
  on conflict do nothing;
end;
$$;

-- 교사 승인 시 그 사람의 대기 중 학생 신청도 함께 승인 처리한다 —
-- 양쪽 목록에 같은 사람이 남는 것을 막는다 (교사는 학생 권한도 포함)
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
  insert into public.approved_students (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
  update public.student_requests set status = 'approved', decided_at = now()
  where user_id = target and status = 'pending';
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"teacher"}'::jsonb
  where id = target;
end;
$$;

-- ── 교사 임명 — 신청 없이 관리자가 바로 만든다 ──────────
-- Google 가입자 등은 학생 승인을 거쳐야 설정의 교사 신청에 닿는데,
-- 관리자가 한 번에 학생 승인 + 교사 임명을 처리할 수 있게 한다.

-- 임명 후보 — 아직 교사·관리자가 아닌 모든 사용자 (관리자 전용)
create or replace function public.list_users()
returns table(user_id uuid, display_name text, email text)
language sql security definer stable set search_path = public
as $$
  select u.id,
         coalesce(u.raw_user_meta_data ->> 'display_name',
                  u.raw_user_meta_data ->> 'full_name',
                  split_part(u.email, '@', 1)),
         coalesce(u.email, '')
  from auth.users u
  where public.is_admin()
    and not exists (select 1 from public.approved_teachers t where t.user_id = u.id)
    and not exists (select 1 from public.admins a where a.user_id = u.id)
  order by 2;
$$;

-- 임명 — 학생 승인 + 교사 등록 + 메타데이터 role 갱신을 한 번에
create or replace function public.promote_teacher(target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  insert into public.approved_students (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
  insert into public.approved_teachers (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
  update public.student_requests set status = 'approved', decided_at = now()
  where user_id = target and status = 'pending';
  update public.teacher_requests set status = 'approved', decided_at = now()
  where user_id = target and status = 'pending';
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"teacher"}'::jsonb
  where id = target;
end;
$$;

-- ── 교사 코드 — 신청 대신 코드로 교사가 된다 ────────────
-- 관리자가 8자리 코드를 발급해 나눠주고, 사용자가 설정에서 입력하면 즉시 교사.
-- 한 번 쓰인 코드는 다시 못 쓴다.

create table if not exists public.teacher_codes (
  code       text        primary key,
  created_by uuid        references auth.users(id),
  created_at timestamptz not null default now(),
  used_by    uuid        references auth.users(id),
  used_at    timestamptz
);

alter table public.teacher_codes enable row level security;

drop policy if exists "teacher_codes admin read" on public.teacher_codes;
create policy "teacher_codes admin read" on public.teacher_codes
  for select using (public.is_admin());

-- 발급 — 반 참가 코드와 같은 8자리 알파벳+숫자 (관리자 전용)
create or replace function public.new_teacher_code()
returns text
language plpgsql security definer set search_path = public
as $$
declare
  c text;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  loop
    select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', (random() * 31)::int + 1, 1), '')
    into c from generate_series(1, 8);
    exit when not exists (select 1 from public.teacher_codes where code = c);
  end loop;
  insert into public.teacher_codes (code, created_by) values (c, auth.uid());
  return c;
end;
$$;

-- 사용 — 코드가 맞으면 학생 승인 + 교사 등록 + role 갱신을 한 번에
create or replace function public.redeem_teacher_code(invite text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if public.is_teacher() then return; end if;
  update public.teacher_codes set used_by = auth.uid(), used_at = now()
  where code = lower(trim(invite)) and used_by is null;
  if not found then raise exception 'invalid teacher code'; end if;
  insert into public.approved_students (user_id, granted_by) values (auth.uid(), auth.uid()) on conflict do nothing;
  insert into public.approved_teachers (user_id, granted_by) values (auth.uid(), auth.uid()) on conflict do nothing;
  update public.student_requests set status = 'approved', decided_at = now()
  where user_id = auth.uid() and status = 'pending';
  update public.teacher_requests set status = 'approved', decided_at = now()
  where user_id = auth.uid() and status = 'pending';
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"teacher"}'::jsonb
  where id = auth.uid();
end;
$$;

-- ── 등급 변경 — 관리자 전용 ─────────────────────────────
-- 본인 등급은 못 바꾼다 — 스스로 관리자를 해제해 잠기는 사고 방지.

-- 교사 → 학생: 배정도 함께 끊는다
create or replace function public.demote_teacher(target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if target = auth.uid() then raise exception 'cannot change own role'; end if;
  delete from public.approved_teachers where user_id = target;
  delete from public.class_teachers where user_id = target;
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"student"}'::jsonb
  where id = target;
end;
$$;

-- 사용자 → 관리자
create or replace function public.promote_admin(target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  insert into public.admins (user_id) values (target) on conflict do nothing;
  insert into public.approved_students (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
  update public.student_requests set status = 'approved', decided_at = now()
  where user_id = target and status = 'pending';
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
  where id = target;
end;
$$;

-- 관리자 해제 — 교사면 교사로, 아니면 학생으로 내려간다
create or replace function public.demote_admin(target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  next_role text;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if target = auth.uid() then raise exception 'cannot change own role'; end if;
  delete from public.admins where user_id = target;
  next_role := case when exists (select 1 from public.approved_teachers where user_id = target)
                    then 'teacher' else 'student' end;
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('role', next_role)
  where id = target;
end;
$$;

-- ── 사용자 목록 — 관리자의 사용자 메뉴용 ────────────────
-- 전원의 역할(admin/teacher/student/unapproved)과 소속 반 수를 돌려준다.
create or replace function public.admin_users()
returns table(user_id uuid, display_name text, email text, role text, class_count bigint)
language sql security definer stable set search_path = public
as $$
  select u.id,
         coalesce(u.raw_user_meta_data ->> 'display_name',
                  u.raw_user_meta_data ->> 'full_name',
                  split_part(u.email, '@', 1)),
         coalesce(u.email, ''),
         case
           when exists (select 1 from public.admins a where a.user_id = u.id) then 'admin'
           when exists (select 1 from public.approved_teachers t where t.user_id = u.id) then 'teacher'
           when exists (select 1 from public.approved_students s where s.user_id = u.id) then 'student'
           else 'unapproved'
         end,
         (select count(*) from public.class_members m where m.user_id = u.id)
         + (select count(*) from public.class_teachers ct where ct.user_id = u.id)
  from auth.users u
  where public.is_admin()
  order by 2;
$$;

-- 대기 목록 RPC가 이메일도 돌려준다 — 누구 신청인지 구분용
drop function if exists public.pending_student_requests();
create or replace function public.pending_student_requests()
returns table(id uuid, user_id uuid, display_name text, email text, created_at timestamptz)
language sql security definer stable set search_path = public
as $$
  select r.id, r.user_id, r.display_name,
         coalesce(u.email, ''), r.created_at
  from public.student_requests r
  join auth.users u on u.id = r.user_id
  where r.status = 'pending' and public.is_teacher()
  order by r.created_at;
$$;

drop function if exists public.pending_teacher_requests();
create or replace function public.pending_teacher_requests()
returns table(id uuid, user_id uuid, display_name text, email text, created_at timestamptz)
language sql security definer stable set search_path = public
as $$
  select r.id, r.user_id, r.display_name,
         coalesce(u.email, ''), r.created_at
  from public.teacher_requests r
  join auth.users u on u.id = r.user_id
  where r.status = 'pending' and public.is_admin()
  order by r.created_at;
$$;
