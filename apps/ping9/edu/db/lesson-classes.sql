-- 레슨별 표시 반 — class-assignment.sql 위에 이어서 실행하는 증분 마이그레이션 (E6.74)
--
-- lesson_classes에 행이 없는 레슨은 모두에게 보인다.
-- 행이 있는 레슨은 그 반의 멤버(+교사·관리자)에게만 보인다.

create table if not exists public.lesson_classes (
  lesson_id  text        not null,
  class_id   uuid        not null references public.classes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lesson_id, class_id)
);

alter table public.lesson_classes enable row level security;

-- 읽기는 전체 공개 — 학생·게스트도 제한 목록을 받아 목록을 걸러야 한다.
-- (lesson_id·class_id 쌍만 노출되고 반 이름은 classes 정책이 막는다)
create policy "lesson_classes read" on public.lesson_classes
  for select using (true);

-- 쓰기는 관리자만 — 표시 반 관리는 관리자가 한다 (E6.82)
create policy "lesson_classes write" on public.lesson_classes
  for all using (public.is_admin()) with check (public.is_admin());
