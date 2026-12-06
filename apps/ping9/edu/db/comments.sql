-- 문제별 댓글 (E6.55) — class-assignment.sql 위에 이어서 실행하는 증분 마이그레이션
--
-- 레슨마다 다는 공개 Q&A 댓글:
--   읽기   — 로그인한 모두 (반과 무관하게 같은 레슨을 푸니까)
--   쓰기   — 로그인한 본인 이름으로
--   지우기 — 작성자 본인 또는 교사·관리자

create table if not exists public.lesson_comments (
  id          uuid        primary key default gen_random_uuid(),
  lesson_id   text        not null,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  author_name text        not null default '학생',
  body        text        not null,
  -- 대댓글 (E6.72) — 답글이면 부모 댓글 id, 최상위면 null
  parent_id   uuid        references public.lesson_comments(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists lesson_comments_lesson on public.lesson_comments (lesson_id, created_at);

alter table public.lesson_comments enable row level security;

drop policy if exists "comments read" on public.lesson_comments;
create policy "comments read" on public.lesson_comments
  for select using (auth.uid() is not null);

drop policy if exists "comments insert" on public.lesson_comments;
create policy "comments insert" on public.lesson_comments
  for insert with check (auth.uid() = user_id);

drop policy if exists "comments delete" on public.lesson_comments;
create policy "comments delete" on public.lesson_comments
  for delete using (auth.uid() = user_id or public.is_teacher());
