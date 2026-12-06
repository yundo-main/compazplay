-- 레슨 진행 상태 자동 저장 (E6.155) — 레슨 플레이 중 토폴로지·CLI 설정이 담긴
-- Document를 서버에 저장해 나중에 이어하기 한다. 캘린더의 학습 활동에도 쓴다.
-- Supabase SQL Editor에서 실행한다.

create table if not exists public.lesson_states (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  lesson_id  text        not null,
  document   jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.lesson_states enable row level security;

-- progress·attempts와 같은 모양: 본인 행 전부 + 반 교사 읽기
create policy "lesson_states own" on public.lesson_states
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "lesson_states teacher read" on public.lesson_states
  for select using (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.user_id = lesson_states.user_id and c.teacher_id = auth.uid()
    )
  );
