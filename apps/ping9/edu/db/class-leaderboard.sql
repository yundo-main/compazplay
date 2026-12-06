-- 반 랭킹 RPC (E6.36)
-- progress 테이블의 RLS는 학생 본인 행·반 교사 행만 열어 주므로, 학생이 반원
-- 전체의 완료 수를 보려면 SECURITY DEFINER 함수가 필요하다.
-- 반 멤버(또는 그 반의 교사)만 결과를 받는다 — 멤버가 아니면 빈 결과.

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
      exists (
        select 1 from public.class_members me
        where me.class_id = cls and me.user_id = auth.uid()
      )
      or exists (
        select 1 from public.classes c
        where c.id = cls and c.teacher_id = auth.uid()
      )
    )
  group by m.user_id, m.display_name
  order by passed_count desc, m.display_name;
$$;
