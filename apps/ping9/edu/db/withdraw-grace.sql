-- 계정 탈퇴 유예 + 관리자 강제 탈퇴 (E6.132)
-- 본인 탈퇴는 auth.users를 바로 지우지 않고 15일 유예 행만 넣는다.
-- 유예 중 로그인하면 복구 화면이 뜨고, 만료분은 pg_cron이 매일 지운다.
-- 관리자 탈퇴는 유예 없이 즉시 삭제한다.

create table if not exists public.withdrawn_users (
  user_id      uuid        primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  delete_after timestamptz not null default (now() + interval '15 days')
);

alter table public.withdrawn_users enable row level security;
-- 클라이언트 정책은 없다 — SECURITY DEFINER 함수만 읽고 쓴다

-- 삭제 전에 cascade 없는 참조를 비우는 내부 헬퍼 (E6.131과 같은 정리)
create or replace function public._clear_user_refs(uid uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.teacher_codes     set created_by = null where created_by = uid;
  update public.teacher_codes     set used_by    = null where used_by    = uid;
  update public.approved_students set granted_by = null where granted_by = uid;
  update public.approved_teachers set granted_by = null where granted_by = uid;
  update public.class_teachers    set granted_by = null where granted_by = uid;
end;
$$;

-- 본인 탈퇴 — E6.131은 즉시 삭제였는데 15일 유예로 바꿨다
create or replace function public.withdraw_account()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요해요';
  end if;
  insert into public.withdrawn_users (user_id) values (auth.uid())
    on conflict (user_id) do nothing;
end;
$$;

-- 유예 상태 — 본인의 완전 삭제 시각. null이면 정상 계정
create or replace function public.my_withdrawal()
returns timestamptz
language sql security definer stable set search_path = public
as $$
  select w.delete_after from public.withdrawn_users w where w.user_id = auth.uid();
$$;

-- 복구 — 유예 행만 지우면 데이터는 전부 그대로다
create or replace function public.cancel_withdrawal()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.withdrawn_users where user_id = auth.uid();
end;
$$;

-- 관리자 강제 탈퇴 — 유예 없이 즉시 삭제한다. 본인 계정은 못 지운다 (설정에서 자기 탈퇴)
create or replace function public.admin_withdraw_user(target uuid)
returns void
language plpgsql security definer set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 쓸 수 있어요';
  end if;
  if target = auth.uid() then
    raise exception '본인 계정은 설정에서 탈퇴해 주세요';
  end if;
  perform public._clear_user_refs(target);
  delete from auth.users where id = target;
end;
$$;

-- 만료분 정리 — pg_cron이 매일 부른다 (파일 맨 아래 스케줄 참고)
create or replace function public.purge_expired_withdrawals()
returns integer
language plpgsql security definer set search_path = public, auth
as $$
declare
  target uuid;
  purged integer := 0;
begin
  for target in
    select user_id from public.withdrawn_users where delete_after <= now()
  loop
    perform public._clear_user_refs(target);
    delete from auth.users where id = target;
    purged := purged + 1;
  end loop;
  return purged;
end;
$$;

-- 사용자 목록에 유예 표시 — admin_users가 delete_after도 돌려준다.
-- 반환형이 바뀌어 drop 후 재생성한다
drop function if exists public.admin_users();
create or replace function public.admin_users()
returns table(user_id uuid, display_name text, email text, role text, class_count bigint, delete_after timestamptz)
language sql security definer stable set search_path = public
as $$
  select u.id,
         coalesce(u.raw_user_meta_data ->> 'display_name',
                  u.raw_user_meta_data ->> 'full_name',
                  split_part(u.email, '@', 1)),
         coalesce(u.email, ''),
         case
           when exists (select 1 from public.admins a where a.user_id = u.id) then 'admin'
           when exists (select 1 from public.approved_teachers t where t.user_id = u.id) then 'teacher'
           when exists (select 1 from public.approved_students s where s.user_id = u.id) then 'student'
           else 'unapproved'
         end,
         (select count(*) from public.class_members m where m.user_id = u.id)
         + (select count(*) from public.class_teachers ct where ct.user_id = u.id),
         w.delete_after
  from auth.users u
  left join public.withdrawn_users w on w.user_id = u.id
  where public.is_admin()
  order by 2;
$$;

-- 만료분 자동 삭제 — Supabase에서 pg_cron 확장을 켠 뒤 아래를 한 번만 실행한다
--   (Database → Extensions → pg_cron enable)
-- 19:00 UTC = 04:00 KST — 매일 새벽 만료 계정을 지운다
--
-- select cron.schedule('purge-withdrawn-users', '0 19 * * *',
--   'select public.purge_expired_withdrawals()');
