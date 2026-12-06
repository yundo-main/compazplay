-- PING9 Edu Supabase 스키마 — 새 프로젝트에 한 번에 적용하는 전체 세팅 (E6.36 후속)
-- Supabase SQL 에디터에 이 파일 전체를 붙여넣고 실행하면 끝.
-- 테이블 5개 + RLS 정책 + RPC 2개(join_class, class_leaderboard)를 만든다.
-- 앱의 관측 동작(교사=본인 반, 학생=본인 행·소속 반)과 같은 정책을 재구성한 것이다.

-- ── 테이블 ─────────────────────────────────────────────

create table public.progress (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  lesson_id  text        not null,
  passed_at  timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.classes (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  join_code  text        not null unique,
  teacher_id uuid        not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id      uuid        not null references public.classes(id) on delete cascade,
  user_id       uuid        not null references auth.users(id) on delete cascade,
  display_name  text        not null default '학생',
  joined_at     timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table public.assignments (
  id         uuid        primary key default gen_random_uuid(),
  class_id   uuid        not null references public.classes(id) on delete cascade,
  lesson_id  text        not null,
  due_at     timestamptz,
  created_at timestamptz not null default now(),
  unique (class_id, lesson_id)
);

create table public.attempts (
  id            bigint generated always as identity primary key,
  user_id       uuid        not null references auth.users(id) on delete cascade,
  lesson_id     text        not null,
  ok            boolean     not null,
  failed_checks jsonb,
  created_at    timestamptz not null default now()
);

create index attempts_user_idx on public.attempts (user_id);

-- ── 멤버십 확인 헬퍼 ────────────────────────────────────
-- class_members의 RLS 안에서 자기 테이블을 참조하면 Postgres가 재귀로 에러를 낸다.
-- SECURITY DEFINER 함수로 감싸 정책 안에서 쓴다.

create or replace function public.is_member_of(cls uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.class_members
    where class_id = cls and user_id = auth.uid()
  );
$$;

-- ── RLS ────────────────────────────────────────────────

alter table public.progress      enable row level security;
alter table public.classes       enable row level security;
alter table public.class_members enable row level security;
alter table public.assignments   enable row level security;
alter table public.attempts      enable row level security;

-- progress: 본인 행 전부 + 반 교사 읽기
create policy "progress own" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress teacher read" on public.progress
  for select using (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.user_id = progress.user_id and c.teacher_id = auth.uid()
    )
  );

-- classes: 교사는 본인 반 전부, 멤버는 읽기만
create policy "classes teacher" on public.classes
  for all using (auth.uid() = teacher_id) with check (auth.uid() = teacher_id);
create policy "classes member read" on public.classes
  for select using (public.is_member_of(classes.id));

-- class_members: 본인 행 전부 + 같은 반 멤버 읽기 + 반 교사 전부
create policy "members own" on public.class_members
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "members classmate read" on public.class_members
  for select using (public.is_member_of(class_members.class_id));
create policy "members teacher" on public.class_members
  for all using (
    exists (
      select 1 from public.classes c
      where c.id = class_members.class_id and c.teacher_id = auth.uid()
    )
  );

-- assignments: 반 교사 전부 + 반 멤버 읽기
create policy "assignments teacher" on public.assignments
  for all using (
    exists (
      select 1 from public.classes c
      where c.id = assignments.class_id and c.teacher_id = auth.uid()
    )
  );
create policy "assignments member read" on public.assignments
  for select using (public.is_member_of(assignments.class_id));

-- attempts: 본인 행 전부 + 반 교사 읽기
create policy "attempts own" on public.attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "attempts teacher read" on public.attempts
  for select using (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.user_id = attempts.user_id and c.teacher_id = auth.uid()
    )
  );

-- ── RPC ────────────────────────────────────────────────

-- 참가 코드로 반에 들어간다. display_name은 가입 메타데이터에서 가져온다.
create or replace function public.join_class(code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cls_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  select id into cls_id from public.classes where join_code = code;
  if cls_id is null then
    raise exception 'invalid join code';
  end if;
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

-- 반 랭킹: 반 멤버·그 반 교사만 멤버별 완료 레슨 수를 본다.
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
      public.is_member_of(cls)
      or exists (
        select 1 from public.classes c
        where c.id = cls and c.teacher_id = auth.uid()
      )
    )
  group by m.user_id, m.display_name
  order by passed_count desc, m.display_name;
$$;
