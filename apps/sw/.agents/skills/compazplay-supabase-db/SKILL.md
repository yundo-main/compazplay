---
name: compazplay-supabase-db
description: >-
  Use this skill before writing SQL, creating migrations, modifying RLS policies,
  or querying the shared Supabase project (sqyamqlvrhignebhtazb) for compazplay.
  Enforces non-breaking additive-only schema rules and reuse of existing edu tables.
---

# compazplay Supabase DB 비파괴 확장 규약

## 1. 대상 프로젝트 및 절대 원칙

- **Project Ref**: `sqyamqlvrhignebhtazb` (`ap-northeast-2`)
- **Non-breaking / Additive-only 원칙**:
  - 기존 18개 교육 테이블(`classes`, `class_members`, `class_teachers`, `admins`, `approved_students`, `approved_teachers`, `progress`, `attempts`, `assignments`, `notices`, `lesson_*`, `qna_*`, `withdrawn_users` 등)과 기존 37개 RPC 함수·RLS 정책은 **절대 수정·삭제하지 않습니다**.
  - 포털 기능 확장은 신규 `portal_*` 테이블 추가 또는 기존 테이블에 영향이 없는 `ADD COLUMN IF NOT EXISTS`로만 진행합니다.

## 2. 기존 DB 객체 재사용 매핑

| 용도 | 재사용하는 기존 객체 | 비고 |
| :--- | :--- | :--- |
| 포털 관리자 판별 | `public.is_admin()` (`public.admins`) | 별도 `portal_admins` 중복 생성 금지 |
| 클래스 단위 사이트 권한 | `public.classes(id)` FK + `public.is_member_of(class_id)` + `public.teaches(class_id)` | `portal_site_access.class_id`로 직결 |
| 클래스 참여 | `public.join_class(code text)` | 기존 초대코드 로직 그대로 호출 |

## 3. 포털 전용 테이블 (`supabase/migrations/001_portal_additive.sql`)

- `public.portal_sites`: 교육 사이트 마스터 (`slug` unique, `visibility`, `auth_mode`, `sort_order`, `is_active`)
- `public.portal_site_access`: 제한형(`restricted`) 사이트의 `user_id` / `class_id` 접근 권한 매핑
- `public.portal_access_logs`: `/go/[slug]` 경유 접속 로그

## 4. SQL 작성 및 MCP 적용 체크리스트

1. 모든 `public` 테이블에 **RLS 활성화** 및 `TO anon` / `TO authenticated` 명시 (`auth.role()` 사용 금지).
2. RLS 내 `auth.uid()`는 성능 최적화를 위해 `(select auth.uid())`로 감쌉니다.
3. 트리거 함수에는 `set search_path = ''`를 지정합니다.
4. 모든 FK 컬럼(`site_id`, `user_id`, `class_id`)에 커버링 인덱스를 생성합니다.
5. **Supabase MCP `apply_migration` 주의**: `DROP POLICY IF EXISTS` / `DROP TRIGGER IF EXISTS` 같은 `DROP` 키워드는 MCP 클라이언트에서 파괴적 명령으로 분류되어 자동 취소될 수 있으므로, 신규 객체 마이그레이션에는 `DROP` 없이 순수 `CREATE` 구문으로 작성합니다.
6. 마이그레이션 적용 직후 반드시:
   - `execute_sql`로 테이블·RLS·시드 데이터 확인
   - `get_advisors` (`type: "security"` 및 `"performance"`) 실행해 신규 객체 경고 0건 검증
