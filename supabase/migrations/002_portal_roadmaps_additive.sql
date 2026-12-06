-- ============================================================
-- compazplay Portal — Learning Roadmaps Additive Migration (002)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 교육 테이블 및 3개 portal_* 테이블 일절 무변경
--       신규 portal_roadmap* 4개 테이블 + 커버링 인덱스 + 단일 RLS + 보호 트리거 추가
-- ============================================================

-- 1) 로드맵 템플릿 / 트랙 마스터
create table if not exists public.portal_roadmaps (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  level text not null default 'beginner'
    check (level in ('beginner', 'intermediate', 'advanced')),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_roadmaps_active
  on public.portal_roadmaps (is_active, created_at desc);

create index if not exists idx_portal_roadmaps_created_by
  on public.portal_roadmaps (created_by)
  where created_by is not null;

alter table public.portal_roadmaps enable row level security;

-- 2) 로드맵 단계 (portal_sites 또는 외부 URL + 선택적 public.progress.lesson_id 연동)
create table if not exists public.portal_roadmap_steps (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.portal_roadmaps(id) on delete cascade,
  step_order integer not null default 10,
  title text not null,
  description text,
  site_id uuid references public.portal_sites(id) on delete set null,
  external_url text,
  linked_lesson_id text,
  estimated_hours numeric(4,1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_roadmap_steps_roadmap_order
  on public.portal_roadmap_steps (roadmap_id, step_order, created_at);

create index if not exists idx_portal_roadmap_steps_site
  on public.portal_roadmap_steps (site_id)
  where site_id is not null;

alter table public.portal_roadmap_steps enable row level security;

-- 3) 교육생별 배정 로드맵
create table if not exists public.portal_student_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  roadmap_id uuid not null references public.portal_roadmaps(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  assigned_by uuid references auth.users(id) on delete set null,
  status text not null default 'active'
    check (status in ('active', 'completed', 'paused')),
  target_date date,
  mentor_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, roadmap_id)
);

create index if not exists idx_portal_student_roadmaps_user
  on public.portal_student_roadmaps (user_id, status);

create index if not exists idx_portal_student_roadmaps_roadmap
  on public.portal_student_roadmaps (roadmap_id);

create index if not exists idx_portal_student_roadmaps_class
  on public.portal_student_roadmaps (class_id)
  where class_id is not null;

create index if not exists idx_portal_student_roadmaps_assigned_by
  on public.portal_student_roadmaps (assigned_by)
  where assigned_by is not null;

alter table public.portal_student_roadmaps enable row level security;

-- 4) 교육생별 단계 진도 · 자가 메모 · 강사 피드백 · 개별 커스텀 추가 단계
create table if not exists public.portal_student_step_progress (
  id uuid primary key default gen_random_uuid(),
  student_roadmap_id uuid not null references public.portal_student_roadmaps(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  step_id uuid references public.portal_roadmap_steps(id) on delete cascade,
  custom_title text,
  custom_description text,
  custom_url text,
  custom_order integer,
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'completed', 'blocked')),
  due_date date,
  student_note text,
  mentor_feedback text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint portal_step_progress_target_chk check (
    step_id is not null or custom_title is not null
  )
);

create unique index if not exists uq_portal_student_step_progress_template_step
  on public.portal_student_step_progress (student_roadmap_id, step_id)
  where step_id is not null;

create index if not exists idx_portal_student_step_progress_roadmap
  on public.portal_student_step_progress (student_roadmap_id);

create index if not exists idx_portal_student_step_progress_user
  on public.portal_student_step_progress (user_id, status);

create index if not exists idx_portal_student_step_progress_step
  on public.portal_student_step_progress (step_id)
  where step_id is not null;

alter table public.portal_student_step_progress enable row level security;

-- ============================================================
-- RLS 정책 (TO authenticated 전용 · 액션당 단일 통합 정책)
-- ============================================================

-- portal_roadmaps
create policy "portal_roadmaps_select"
  on public.portal_roadmaps
  for select
  to authenticated
  using (
    public.is_teacher()
    or (
      is_active = true
      and exists (
        select 1
        from public.portal_student_roadmaps sr
        where sr.roadmap_id = portal_roadmaps.id
          and sr.user_id = (select auth.uid())
      )
    )
  );

create policy "portal_roadmaps_insert"
  on public.portal_roadmaps
  for insert
  to authenticated
  with check (public.is_teacher());

create policy "portal_roadmaps_update"
  on public.portal_roadmaps
  for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

create policy "portal_roadmaps_delete"
  on public.portal_roadmaps
  for delete
  to authenticated
  using (public.is_teacher());

-- portal_roadmap_steps
create policy "portal_roadmap_steps_select"
  on public.portal_roadmap_steps
  for select
  to authenticated
  using (
    public.is_teacher()
    or exists (
      select 1
      from public.portal_student_roadmaps sr
      where sr.roadmap_id = portal_roadmap_steps.roadmap_id
        and sr.user_id = (select auth.uid())
    )
  );

create policy "portal_roadmap_steps_insert"
  on public.portal_roadmap_steps
  for insert
  to authenticated
  with check (public.is_teacher());

create policy "portal_roadmap_steps_update"
  on public.portal_roadmap_steps
  for update
  to authenticated
  using (public.is_teacher())
  with check (public.is_teacher());

create policy "portal_roadmap_steps_delete"
  on public.portal_roadmap_steps
  for delete
  to authenticated
  using (public.is_teacher());

-- portal_student_roadmaps
create policy "portal_student_roadmaps_select"
  on public.portal_student_roadmaps
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      public.is_teacher()
      and (
        (class_id is not null and public.teaches(class_id))
        or exists (
          select 1
          from public.class_members m
          where m.user_id = portal_student_roadmaps.user_id
            and public.teaches(m.class_id)
        )
      )
    )
  );

create policy "portal_student_roadmaps_insert"
  on public.portal_student_roadmaps
  for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.is_teacher()
      and (
        (class_id is not null and public.teaches(class_id))
        or exists (
          select 1
          from public.class_members m
          where m.user_id = portal_student_roadmaps.user_id
            and public.teaches(m.class_id)
        )
      )
    )
  );

create policy "portal_student_roadmaps_update"
  on public.portal_student_roadmaps
  for update
  to authenticated
  using (
    public.is_admin()
    or (
      public.is_teacher()
      and (
        (class_id is not null and public.teaches(class_id))
        or exists (
          select 1
          from public.class_members m
          where m.user_id = portal_student_roadmaps.user_id
            and public.teaches(m.class_id)
        )
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_teacher()
      and (
        (class_id is not null and public.teaches(class_id))
        or exists (
          select 1
          from public.class_members m
          where m.user_id = portal_student_roadmaps.user_id
            and public.teaches(m.class_id)
        )
      )
    )
  );

create policy "portal_student_roadmaps_delete"
  on public.portal_student_roadmaps
  for delete
  to authenticated
  using (
    public.is_admin()
    or (
      public.is_teacher()
      and (
        (class_id is not null and public.teaches(class_id))
        or exists (
          select 1
          from public.class_members m
          where m.user_id = portal_student_roadmaps.user_id
            and public.teaches(m.class_id)
        )
      )
    )
  );

-- portal_student_step_progress
create policy "portal_student_step_progress_select"
  on public.portal_student_step_progress
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      public.is_teacher()
      and exists (
        select 1
        from public.class_members m
        where m.user_id = portal_student_step_progress.user_id
          and public.teaches(m.class_id)
      )
    )
  );

create policy "portal_student_step_progress_insert"
  on public.portal_student_step_progress
  for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.is_teacher()
      and exists (
        select 1
        from public.class_members m
        where m.user_id = portal_student_step_progress.user_id
          and public.teaches(m.class_id)
      )
    )
    or (
      user_id = (select auth.uid())
      and step_id is not null
      and custom_title is null
      and custom_description is null
      and custom_url is null
      and custom_order is null
      and mentor_feedback is null
      and due_date is null
      and exists (
        select 1
        from public.portal_student_roadmaps sr
        where sr.id = portal_student_step_progress.student_roadmap_id
          and sr.user_id = (select auth.uid())
      )
    )
  );

create policy "portal_student_step_progress_update"
  on public.portal_student_step_progress
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      public.is_teacher()
      and exists (
        select 1
        from public.class_members m
        where m.user_id = portal_student_step_progress.user_id
          and public.teaches(m.class_id)
      )
    )
  )
  with check (
    user_id = (select auth.uid())
    or public.is_admin()
    or (
      public.is_teacher()
      and exists (
        select 1
        from public.class_members m
        where m.user_id = portal_student_step_progress.user_id
          and public.teaches(m.class_id)
      )
    )
  );

create policy "portal_student_step_progress_delete"
  on public.portal_student_step_progress
  for delete
  to authenticated
  using (
    public.is_admin()
    or (
      public.is_teacher()
      and exists (
        select 1
        from public.class_members m
        where m.user_id = portal_student_step_progress.user_id
          and public.teaches(m.class_id)
      )
    )
  );

-- ============================================================
-- 트리거: updated_at 자동 갱신 + 학생의 강사 전용 컬럼 변조 차단
-- ============================================================

create or replace function public.portal_guard_student_step_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_teacher() then
    if new.student_roadmap_id is distinct from old.student_roadmap_id
       or new.user_id is distinct from old.user_id
       or new.step_id is distinct from old.step_id
       or new.custom_title is distinct from old.custom_title
       or new.custom_description is distinct from old.custom_description
       or new.custom_url is distinct from old.custom_url
       or new.custom_order is distinct from old.custom_order
       or new.due_date is distinct from old.due_date
       or new.mentor_feedback is distinct from old.mentor_feedback then
      raise exception 'Students can only update status, student_note, and completed_at';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_portal_roadmaps_updated_at
  before update on public.portal_roadmaps
  for each row
  execute function public.portal_set_updated_at();

create trigger trg_portal_roadmap_steps_updated_at
  before update on public.portal_roadmap_steps
  for each row
  execute function public.portal_set_updated_at();

create trigger trg_portal_student_roadmaps_updated_at
  before update on public.portal_student_roadmaps
  for each row
  execute function public.portal_set_updated_at();

create trigger trg_portal_student_step_progress_guard
  before update on public.portal_student_step_progress
  for each row
  execute function public.portal_guard_student_step_update();

create trigger trg_portal_student_step_progress_updated_at
  before update on public.portal_student_step_progress
  for each row
  execute function public.portal_set_updated_at();

-- ============================================================
-- 초기 샘플 시드: Ping9 Edu 네트워크 기초 항로 (기존 progress.lesson_id 연동)
-- ============================================================

insert into public.portal_roadmaps (slug, title, description, level, is_active)
values (
  'ping9-network-basics',
  'Ping9 네트워크 기초 항로',
  'Ping9 Edu의 핵심 네트워크 실습(IP, 서브넷 마스크, ARP, VLAN)을 단계별로 완주하는 기초 학습 로드맵입니다.',
  'beginner',
  true
)
on conflict (slug) do nothing;

insert into public.portal_roadmap_steps (
  roadmap_id, step_order, title, description, site_id, linked_lesson_id, estimated_hours
)
select
  r.id,
  v.step_order,
  v.title,
  v.description,
  (select s.id from public.portal_sites s where s.slug = 'ping9-edu' limit 1),
  v.linked_lesson_id,
  v.estimated_hours
from public.portal_roadmaps r
cross join (
  values
    (10, '1단계: 첫 번째 Ping 통신 이해', '네트워크 기본 연결 점검과 ICMP Echo 요청/응답 흐름을 실습합니다.', 'n1-first-ping', 1.5::numeric),
    (20, '2단계: IP 클래스와 서브넷 마스크', 'IPv4 주소 체계와 서브넷 마스크 계산 및 잘못된 IP 디버깅을 학습합니다.', 'n1-classful-masks', 2.0::numeric),
    (30, '3단계: ARP 프로토콜과 이웃 탐색', 'MAC 주소 해석 과정과 ARP 테이블 동작 원리를 실습으로 확인합니다.', 'n2-arp-neighbor', 2.0::numeric),
    (40, '4단계: VLAN 네트워크 분리 설계', '브로드캐스트 도메인 분리와 팀별 VLAN 구성 실습을 완료합니다.', 'n3-vlan-split', 2.5::numeric)
) as v(step_order, title, description, linked_lesson_id, estimated_hours)
where r.slug = 'ping9-network-basics'
  and not exists (
    select 1
    from public.portal_roadmap_steps existing
    where existing.roadmap_id = r.id
      and existing.linked_lesson_id = v.linked_lesson_id
  );
