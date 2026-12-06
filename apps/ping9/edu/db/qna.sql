-- Q&A 게시판 (E6.118) — comments-replies.sql 위에 이어서 실행하는 증분 마이그레이션
--
-- 레슨과 무관하게 올리는 질문·답변 게시판:
--   읽기   — 로그인한 모두 (게스트 제외)
--   쓰기   — 로그인한 본인 이름으로 (글·답글)
--   지우기 — 작성자 본인 또는 교사·관리자 (is_teacher)
-- 글(질문)이 지워지면 답글도 같이 지워진다. 답글의 답글은 parent_id로 잇는다.

create table if not exists public.qna_posts (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  author_name text        not null default '학생',
  title       text        not null,
  body        text        not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.qna_comments (
  id          uuid        primary key default gen_random_uuid(),
  post_id     uuid        not null references public.qna_posts(id) on delete cascade,
  user_id     uuid        not null references auth.users(id) on delete cascade,
  author_name text        not null default '학생',
  body        text        not null,
  parent_id   uuid        references public.qna_comments(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index if not exists qna_posts_created on public.qna_posts (created_at desc);
create index if not exists qna_comments_post on public.qna_comments (post_id, created_at);
create index if not exists qna_comments_parent on public.qna_comments (parent_id);

alter table public.qna_posts enable row level security;
alter table public.qna_comments enable row level security;

drop policy if exists "qna posts read" on public.qna_posts;
create policy "qna posts read" on public.qna_posts
  for select using (auth.uid() is not null);

drop policy if exists "qna posts insert" on public.qna_posts;
create policy "qna posts insert" on public.qna_posts
  for insert with check (auth.uid() = user_id);

drop policy if exists "qna posts delete" on public.qna_posts;
create policy "qna posts delete" on public.qna_posts
  for delete using (auth.uid() = user_id or public.is_teacher());

drop policy if exists "qna comments read" on public.qna_comments;
create policy "qna comments read" on public.qna_comments
  for select using (auth.uid() is not null);

drop policy if exists "qna comments insert" on public.qna_comments;
create policy "qna comments insert" on public.qna_comments
  for insert with check (auth.uid() = user_id);

drop policy if exists "qna comments delete" on public.qna_comments;
create policy "qna comments delete" on public.qna_comments
  for delete using (auth.uid() = user_id or public.is_teacher());
