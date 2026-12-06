-- 계정 탈퇴 (E6.131) — 본인이 자기 auth.users 행을 지운다.
-- auth.users 삭제가 on delete cascade로 진도·반 명단·시도·댓글·Q&A·신청·승인을 정리하고,
-- 교사가 탈퇴하면 classes.teacher_id cascade로 그 교사의 반(과제·노출 레슨·명단)도 함께 지워진다.
-- cascade가 없는 참조(*.granted_by, teacher_codes.created_by/used_by)는 삭제가 막히니 먼저 비운다.
-- notices.author_id는 on delete set null이라 쓴 공지는 '작성자 없음'으로 남는다.

create or replace function public.withdraw_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception '로그인이 필요해요';
  end if;

  update public.teacher_codes     set created_by = null where created_by = uid;
  update public.teacher_codes     set used_by    = null where used_by    = uid;
  update public.approved_students set granted_by = null where granted_by = uid;
  update public.approved_teachers set granted_by = null where granted_by = uid;
  update public.class_teachers    set granted_by = null where granted_by = uid;

  delete from auth.users where id = uid;
end;
$$;
