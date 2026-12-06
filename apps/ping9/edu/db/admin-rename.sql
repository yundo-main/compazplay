-- 관리자·교사의 사용자 이름 변경 (E6.122)
-- 관리자는 누구든, 교사는 자기 반(teaches) 학생만 바꿀 수 있다.
-- display_name의 원본은 auth.users의 user 메타데이터고, 반 명단(class_members)과
-- 승인 신청(student_requests·teacher_requests)은 참가·신청 시점의 사본을 쓴다.
-- 원본만 고치면 명단·랭킹에 옛 이름이 남으므로 사본도 같이 갱신한다.

create or replace function public.admin_set_display_name(target uuid, new_name text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  trimmed text := btrim(new_name);
begin
  if not public.is_admin() and not (
    public.is_teacher() and exists (
      select 1 from public.class_members m
      where m.user_id = target and public.teaches(m.class_id))
  ) then raise exception 'not allowed'; end if;
  if trimmed = '' or length(trimmed) > 40 then raise exception 'invalid name'; end if;
  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('display_name', trimmed)
  where id = target;
  update public.class_members set display_name = trimmed where user_id = target;
  update public.student_requests set display_name = trimmed where user_id = target and status = 'pending';
  update public.teacher_requests set display_name = trimmed where user_id = target and status = 'pending';
end;
$$;
