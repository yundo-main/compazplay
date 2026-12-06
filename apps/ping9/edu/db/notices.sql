-- 공지사항 (E6.53) — class-assignment.sql 위에 이어서 실행하는 증분 마이그레이션
--
-- 범위 세 가지:
--   global  — 로그인한 모두에게 (관리자만 작성)
--   class   — 특정 반 멤버에게 (배정 교사·관리자가 작성)
--   teacher — 교사·관리자에게만 (관리자만 작성)

create table if not exists public.notices (
  id         uuid        primary key default gen_random_uuid(),
  scope      text        not null check (scope in ('global', 'class', 'teacher')),
  class_id   uuid        references public.classes(id) on delete cascade,
  title      text        not null,
  body       text        not null,
  author_id  uuid        references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  -- class 범위면 반 지정이 필수, 아니면 지정이 없어야 한다
  check ((scope = 'class') = (class_id is not null))
);

create index if not exists notices_created on public.notices (created_at desc);
create index if not exists notices_class on public.notices (class_id) where class_id is not null;

alter table public.notices enable row level security;

-- 읽기: 전체 공지는 로그인한 모두, 교사 공지는 교사·관리자,
-- 반 공지는 그 반 멤버·배정 교사·관리자
drop policy if exists "notices read" on public.notices;
create policy "notices read" on public.notices
  for select using (
    scope = 'global'
    or (scope = 'teacher' and public.is_teacher())
    or (scope = 'class' and (
      public.teaches(class_id)
      or exists (select 1 from public.class_members m
                 where m.class_id = notices.class_id and m.user_id = auth.uid())))
  );

-- 쓰기: 관리자는 모든 범위, 교사는 배정된 반 공지만 — 작성자는 본인
drop policy if exists "notices insert" on public.notices;
create policy "notices insert" on public.notices
  for insert with check (
    author_id = auth.uid()
    and (public.is_admin() or (scope = 'class' and public.teaches(class_id)))
  );

-- 지우기: 관리자 또는 작성자 본인
drop policy if exists "notices delete" on public.notices;
create policy "notices delete" on public.notices
  for delete using (public.is_admin() or author_id = auth.uid());
