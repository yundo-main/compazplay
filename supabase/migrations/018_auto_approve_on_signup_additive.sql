-- ============================================================================
-- 018_auto_approve_on_signup_additive.sql
-- 신규 가입자(이메일 · OAuth) 무조건 자동 승인 트리거 + 기존 미승인 계정 일괄 승인
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 비파괴 Additive-only (기존 테이블/RLS/RPC 일절 무변경)
-- ============================================================================

-- 1) 전역 가입 승인제 토글을 비활성(자동 승인)으로 고정
insert into public.portal_settings (key, value, updated_at)
values ('require_signup_approval', '{"enabled": false}'::jsonb, now())
on conflict (key) do update
  set value = '{"enabled": false}'::jsonb,
      updated_at = now();

-- 2) auth.users 신규 가입 시 무조건 approved_students에 자동 등록하는 트리거 함수
create or replace function public.portal_auto_approve_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.approved_students (user_id, granted_at)
  values (new.id, now())
  on conflict (user_id) do nothing;

  return new;
exception
  when others then
    -- 트리거 예외가 신규 회원가입을 절대 막지 않도록 안전 폴백
    return new;
end;
$$;

revoke all on function public.portal_auto_approve_new_user() from public, anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'auth'
      and c.relname = 'users'
      and t.tgname = 'trg_portal_auto_approve_new_user'
  ) then
    create trigger trg_portal_auto_approve_new_user
      after insert on auth.users
      for each row
      execute function public.portal_auto_approve_new_user();
  end if;
end
$$;

-- 3) 기존 가입자 중 approved_students 미등록 계정을 일괄 자동 승인
insert into public.approved_students (user_id, granted_at)
select u.id, now()
from auth.users u
where not exists (
  select 1 from public.approved_students a where a.user_id = u.id
)
on conflict (user_id) do nothing;

-- 4) 기존 대기 중(pending) 승인 요청도 일괄 승인 처리
update public.student_requests
set status = 'approved',
    decided_at = coalesce(decided_at, now())
where status = 'pending';
