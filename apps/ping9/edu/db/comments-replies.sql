-- 댓글의 대댓글 (E6.72) — comments.sql 위에 이어서 실행하는 증분 마이그레이션
--
-- parent_id가 달린 댓글은 그 댓글의 답글이다. 부모가 지워지면 답글도 같이 지워진다.
-- RLS 정책은 comments.sql의 그대로 — 쓰기·지우기 권한이 답글에도 같게 적용된다.

alter table public.lesson_comments
  add column if not exists parent_id uuid references public.lesson_comments(id) on delete cascade;

create index if not exists lesson_comments_parent on public.lesson_comments (parent_id);
