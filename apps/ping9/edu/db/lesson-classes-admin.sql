-- 레슨 표시 반 관리를 관리자 전용으로 (E6.82) — lesson-classes.sql 위에 이어서 실행
-- 배정 교사는 더 이상 표시 반을 바꾸지 못하고 관리자만 관리한다.

drop policy if exists "lesson_classes write" on public.lesson_classes;
create policy "lesson_classes write" on public.lesson_classes
  for all using (public.is_admin()) with check (public.is_admin());
