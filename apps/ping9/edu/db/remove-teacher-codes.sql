-- 교사 코드 제거 (E6.55) — 코드 대신 관리자가 사용자 메뉴에서 직접 교사를 임명한다.
-- class-assignment.sql 뒤에 실행하는 증분 마이그레이션

drop function if exists public.redeem_teacher_code(text);
drop function if exists public.new_teacher_code();
drop table if exists public.teacher_codes;
