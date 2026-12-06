-- 반 직접 배정 (E6.124) — 참가 코드 없이 관리자·교사가 학생을 반에 넣는다.
-- 관리자는 어떤 반에든, 교사는 자기 반(teaches)에만. 대상은 승인된 학생만
-- 노출하지만 미승인 사용자를 넣어도 멤버십만 생기고 승인은 별도다.

-- 추가 후보 — 승인된 학생 중 아직 이 반에 없는 사람 (관리자 또는 이 반 교사)
create or replace function public.class_member_candidates(cls uuid)
returns table(user_id uuid, display_name text)
language sql security definer stable set search_path = public
as $$
  select u.id,
         coalesce(u.raw_user_meta_data ->> 'display_name',
                  u.raw_user_meta_data ->> 'full_name',
                  split_part(u.email, '@', 1))
  from public.approved_students s join auth.users u on u.id = s.user_id
  where (public.is_admin() or public.teaches(cls))
    and not exists (select 1 from public.class_members m
                    where m.class_id = cls and m.user_id = u.id)
  order by 2;
$$;

-- 직접 배정 — 멤버십 행을 넣는다 (이미 있으면 무시)
create or replace function public.add_class_member(cls uuid, target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() and not public.teaches(cls) then raise exception 'not allowed'; end if;
  insert into public.class_members (class_id, user_id, display_name)
  select cls, u.id,
         coalesce(u.raw_user_meta_data ->> 'display_name',
                  u.raw_user_meta_data ->> 'full_name',
                  split_part(u.email, '@', 1))
  from auth.users u where u.id = target
  on conflict do nothing;
end;
$$;
