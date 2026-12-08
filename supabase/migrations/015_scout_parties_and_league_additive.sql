-- ============================================================================
-- 015_scout_parties_and_league_additive.sql
-- 스토리보드 11-scouts.md (정찰대 & 원정대 내부 리그; 용병단은 비활성)
-- 대상 프로젝트: sqyamqlvrhignebhtazb (ap-northeast-2)
-- 원칙: 기존 18개 교육 테이블(classes, class_members, class_teachers 등) 및
--       기존 RPC/RLS 일절 무변경 (Non-breaking / Additive-only)
-- ============================================================================

-- 1) 정찰대 (Scout Party)
create table if not exists public.portal_scout_parties (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  leader_id uuid not null references auth.users(id) on delete cascade,
  crest text not null default 'compass',
  color text not null default '#b8873c',
  motto text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portal_scout_parties_class_id
  on public.portal_scout_parties (class_id);

create index if not exists idx_portal_scout_parties_leader_id
  on public.portal_scout_parties (leader_id);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_portal_scout_parties_updated_at'
  ) then
    create trigger trg_portal_scout_parties_updated_at
      before update on public.portal_scout_parties
      for each row execute function public.portal_unified_touch_updated_at();
  end if;
end
$$;

-- 2) 정찰대원 (3~6인, 원정대당 1개 정찰대 소속)
create table if not exists public.portal_scout_members (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.portal_scout_parties(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '탐험가',
  role text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  unique (class_id, user_id)
);

create index if not exists idx_portal_scout_members_party_id
  on public.portal_scout_members (party_id);

create index if not exists idx_portal_scout_members_user_id
  on public.portal_scout_members (user_id);

-- 3) 정찰 기록 (공유 노트 · 질문/답변)
create table if not exists public.portal_scout_notes (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.portal_scout_parties(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '탐험가',
  note_type text not null default 'note' check (note_type in ('question', 'answer', 'note')),
  sea_key text,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_scout_notes_party_id
  on public.portal_scout_notes (party_id);

create index if not exists idx_portal_scout_notes_class_id
  on public.portal_scout_notes (class_id);

create index if not exists idx_portal_scout_notes_author_id
  on public.portal_scout_notes (author_id);

-- 4) 지도 조각 로그 (그룹 점수)
create table if not exists public.portal_scout_fragments (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.portal_scout_parties(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  sea_key text,
  source_type text not null check (
    source_type in ('quest', 'answer', 'weekly_full_participation', 'rank_up', 'duel_win', 'manual')
  ),
  fragments integer not null check (fragments <> 0),
  reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_portal_scout_fragments_party_id
  on public.portal_scout_fragments (party_id);

create index if not exists idx_portal_scout_fragments_class_id
  on public.portal_scout_fragments (class_id);

create index if not exists idx_portal_scout_fragments_user_id
  on public.portal_scout_fragments (user_id);

create index if not exists idx_portal_scout_fragments_class_sea
  on public.portal_scout_fragments (class_id, sea_key);

-- 5) 정찰 대결 (1:1)
create table if not exists public.portal_scout_duels (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  challenger_party_id uuid not null references public.portal_scout_parties(id) on delete cascade,
  opponent_party_id uuid not null references public.portal_scout_parties(id) on delete cascade,
  quest_set_title text not null,
  stake_fragments integer not null default 15,
  status text not null default 'active' check (status in ('pending', 'active', 'completed', 'cancelled')),
  winner_party_id uuid references public.portal_scout_parties(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (challenger_party_id <> opponent_party_id)
);

create index if not exists idx_portal_scout_duels_class_id
  on public.portal_scout_duels (class_id);

create index if not exists idx_portal_scout_duels_challenger_party_id
  on public.portal_scout_duels (challenger_party_id);

create index if not exists idx_portal_scout_duels_opponent_party_id
  on public.portal_scout_duels (opponent_party_id);

create index if not exists idx_portal_scout_duels_winner_party_id
  on public.portal_scout_duels (winner_party_id);

create index if not exists idx_portal_scout_duels_created_by
  on public.portal_scout_duels (created_by);

-- ============================================================================
-- 6) RLS 활성화 및 정책 (5개 테이블 모두 command별 단일 permissive 정책, TO authenticated)
-- ============================================================================
alter table public.portal_scout_parties enable row level security;
alter table public.portal_scout_members enable row level security;
alter table public.portal_scout_notes enable row level security;
alter table public.portal_scout_fragments enable row level security;
alter table public.portal_scout_duels enable row level security;

do $$
begin
  -- portal_scout_parties
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_parties'
      and policyname = 'portal_scout_parties_select_member_or_staff'
  ) then
    create policy portal_scout_parties_select_member_or_staff
      on public.portal_scout_parties
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = portal_scout_parties.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.classes c
          where c.id = portal_scout_parties.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_parties'
      and policyname = 'portal_scout_parties_insert_staff'
  ) then
    create policy portal_scout_parties_insert_staff
      on public.portal_scout_parties
      for insert
      to authenticated
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_parties'
      and policyname = 'portal_scout_parties_update_staff'
  ) then
    create policy portal_scout_parties_update_staff
      on public.portal_scout_parties
      for update
      to authenticated
      using (public.is_admin() or public.is_teacher())
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_parties'
      and policyname = 'portal_scout_parties_delete_staff'
  ) then
    create policy portal_scout_parties_delete_staff
      on public.portal_scout_parties
      for delete
      to authenticated
      using (public.is_admin() or public.is_teacher());
  end if;

  -- portal_scout_members
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_members'
      and policyname = 'portal_scout_members_select_member_or_staff'
  ) then
    create policy portal_scout_members_select_member_or_staff
      on public.portal_scout_members
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = portal_scout_members.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.classes c
          where c.id = portal_scout_members.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_members'
      and policyname = 'portal_scout_members_insert_staff'
  ) then
    create policy portal_scout_members_insert_staff
      on public.portal_scout_members
      for insert
      to authenticated
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_members'
      and policyname = 'portal_scout_members_update_staff'
  ) then
    create policy portal_scout_members_update_staff
      on public.portal_scout_members
      for update
      to authenticated
      using (public.is_admin() or public.is_teacher())
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_members'
      and policyname = 'portal_scout_members_delete_staff'
  ) then
    create policy portal_scout_members_delete_staff
      on public.portal_scout_members
      for delete
      to authenticated
      using (public.is_admin() or public.is_teacher());
  end if;

  -- portal_scout_notes
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_notes'
      and policyname = 'portal_scout_notes_select_member_or_staff'
  ) then
    create policy portal_scout_notes_select_member_or_staff
      on public.portal_scout_notes
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = portal_scout_notes.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.classes c
          where c.id = portal_scout_notes.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_notes'
      and policyname = 'portal_scout_notes_insert_staff'
  ) then
    create policy portal_scout_notes_insert_staff
      on public.portal_scout_notes
      for insert
      to authenticated
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_notes'
      and policyname = 'portal_scout_notes_update_staff'
  ) then
    create policy portal_scout_notes_update_staff
      on public.portal_scout_notes
      for update
      to authenticated
      using (public.is_admin() or public.is_teacher())
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_notes'
      and policyname = 'portal_scout_notes_delete_staff'
  ) then
    create policy portal_scout_notes_delete_staff
      on public.portal_scout_notes
      for delete
      to authenticated
      using (public.is_admin() or public.is_teacher());
  end if;

  -- portal_scout_fragments
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_fragments'
      and policyname = 'portal_scout_fragments_select_member_or_staff'
  ) then
    create policy portal_scout_fragments_select_member_or_staff
      on public.portal_scout_fragments
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = portal_scout_fragments.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.classes c
          where c.id = portal_scout_fragments.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_fragments'
      and policyname = 'portal_scout_fragments_insert_staff'
  ) then
    create policy portal_scout_fragments_insert_staff
      on public.portal_scout_fragments
      for insert
      to authenticated
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_fragments'
      and policyname = 'portal_scout_fragments_update_staff'
  ) then
    create policy portal_scout_fragments_update_staff
      on public.portal_scout_fragments
      for update
      to authenticated
      using (public.is_admin() or public.is_teacher())
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_fragments'
      and policyname = 'portal_scout_fragments_delete_staff'
  ) then
    create policy portal_scout_fragments_delete_staff
      on public.portal_scout_fragments
      for delete
      to authenticated
      using (public.is_admin() or public.is_teacher());
  end if;

  -- portal_scout_duels
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_duels'
      and policyname = 'portal_scout_duels_select_member_or_staff'
  ) then
    create policy portal_scout_duels_select_member_or_staff
      on public.portal_scout_duels
      for select
      to authenticated
      using (
        public.is_admin()
        or public.is_teacher()
        or public.is_member_of(class_id)
        or exists (
          select 1 from public.class_teachers ct
          where ct.class_id = portal_scout_duels.class_id
            and ct.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.classes c
          where c.id = portal_scout_duels.class_id
            and c.teacher_id = (select auth.uid())
        )
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_duels'
      and policyname = 'portal_scout_duels_insert_staff'
  ) then
    create policy portal_scout_duels_insert_staff
      on public.portal_scout_duels
      for insert
      to authenticated
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_duels'
      and policyname = 'portal_scout_duels_update_staff'
  ) then
    create policy portal_scout_duels_update_staff
      on public.portal_scout_duels
      for update
      to authenticated
      using (public.is_admin() or public.is_teacher())
      with check (public.is_admin() or public.is_teacher());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'portal_scout_duels'
      and policyname = 'portal_scout_duels_delete_staff'
  ) then
    create policy portal_scout_duels_delete_staff
      on public.portal_scout_duels
      for delete
      to authenticated
      using (public.is_admin() or public.is_teacher());
  end if;
end
$$;

-- ============================================================================
-- 7) 안전 RPC (SECURITY DEFINER, set search_path = '', authenticated 전용)
-- ============================================================================

-- 7-1) 정찰대 결성 RPC
create or replace function public.create_scout_party(
  p_class_id uuid,
  p_name text,
  p_crest text default 'compass',
  p_color text default '#b8873c',
  p_motto text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := trim(coalesce(p_name, ''));
  v_crest text := coalesce(nullif(trim(coalesce(p_crest, '')), ''), 'compass');
  v_color text := coalesce(nullif(trim(coalesce(p_color, '')), ''), '#b8873c');
  v_motto text := trim(coalesce(p_motto, ''));
  v_is_allowed boolean := false;
  v_display_name text;
  v_party_id uuid;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if p_class_id is null or not exists (select 1 from public.classes c where c.id = p_class_id) then
    raise exception '유효하지 않은 원정대입니다.';
  end if;

  if v_name = '' then
    raise exception '정찰대 이름을 입력해 주세요.';
  end if;

  select (
    public.is_admin()
    or public.is_teacher()
    or exists (
      select 1 from public.class_members cm
      where cm.class_id = p_class_id and cm.user_id = v_uid
    )
    or exists (
      select 1 from public.class_teachers ct
      where ct.class_id = p_class_id and ct.user_id = v_uid
    )
    or exists (
      select 1 from public.classes c
      where c.id = p_class_id and c.teacher_id = v_uid
    )
  ) into v_is_allowed;

  if not v_is_allowed then
    raise exception '해당 원정대 소속 대원만 정찰대를 결성할 수 있습니다.';
  end if;

  if exists (
    select 1
    from public.portal_scout_members sm
    where sm.class_id = p_class_id
      and sm.user_id = v_uid
  ) then
    raise exception '원정대당 하나의 정찰대에만 소속될 수 있습니다.';
  end if;

  select coalesce(
    (
      select nullif(trim(cm.display_name), '')
      from public.class_members cm
      where cm.class_id = p_class_id and cm.user_id = v_uid
      limit 1
    ),
    (
      select coalesce(
        nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
        nullif(split_part(coalesce(u.email, ''), '@', 1), '')
      )
      from auth.users u
      where u.id = v_uid
    ),
    '탐험가'
  ) into v_display_name;

  insert into public.portal_scout_parties (class_id, name, leader_id, crest, color, motto)
  values (p_class_id, v_name, v_uid, v_crest, v_color, v_motto)
  returning id into v_party_id;

  insert into public.portal_scout_members (party_id, class_id, user_id, display_name, role)
  values (v_party_id, p_class_id, v_uid, v_display_name, 'leader');

  return jsonb_build_object(
    'party_id', v_party_id,
    'class_id', p_class_id,
    'name', v_name,
    'crest', v_crest,
    'color', v_color,
    'motto', v_motto,
    'leader_id', v_uid
  );
end;
$$;

revoke all on function public.create_scout_party(uuid, text, text, text, text) from public, anon;
grant execute on function public.create_scout_party(uuid, text, text, text, text) to authenticated;

-- 7-2) 정찰대 합류 RPC
create or replace function public.join_scout_party(p_party_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_class_id uuid;
  v_is_allowed boolean := false;
  v_member_count integer := 0;
  v_display_name text;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select sp.class_id
    into v_class_id
  from public.portal_scout_parties sp
  where sp.id = p_party_id
  for update;

  if v_class_id is null then
    raise exception '정찰대를 찾을 수 없습니다.';
  end if;

  select (
    public.is_admin()
    or public.is_teacher()
    or exists (
      select 1 from public.class_members cm
      where cm.class_id = v_class_id and cm.user_id = v_uid
    )
    or exists (
      select 1 from public.class_teachers ct
      where ct.class_id = v_class_id and ct.user_id = v_uid
    )
    or exists (
      select 1 from public.classes c
      where c.id = v_class_id and c.teacher_id = v_uid
    )
  ) into v_is_allowed;

  if not v_is_allowed then
    raise exception '해당 원정대 소속 대원만 정찰대에 합류할 수 있습니다.';
  end if;

  if exists (
    select 1
    from public.portal_scout_members sm
    where sm.class_id = v_class_id
      and sm.user_id = v_uid
  ) then
    raise exception '원정대당 하나의 정찰대에만 소속될 수 있습니다.';
  end if;

  select count(*)::integer
    into v_member_count
  from public.portal_scout_members sm
  where sm.party_id = p_party_id;

  if v_member_count >= 6 then
    raise exception '정찰대는 최대 6인까지 참여할 수 있습니다.';
  end if;

  select coalesce(
    (
      select nullif(trim(cm.display_name), '')
      from public.class_members cm
      where cm.class_id = v_class_id and cm.user_id = v_uid
      limit 1
    ),
    (
      select coalesce(
        nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
        nullif(split_part(coalesce(u.email, ''), '@', 1), '')
      )
      from auth.users u
      where u.id = v_uid
    ),
    '탐험가'
  ) into v_display_name;

  insert into public.portal_scout_members (party_id, class_id, user_id, display_name, role)
  values (p_party_id, v_class_id, v_uid, v_display_name, 'member');

  v_member_count := v_member_count + 1;

  return jsonb_build_object(
    'party_id', p_party_id,
    'class_id', v_class_id,
    'member_count', v_member_count
  );
end;
$$;

revoke all on function public.join_scout_party(uuid) from public, anon;
grant execute on function public.join_scout_party(uuid) to authenticated;

-- 7-3) 정찰대 탈퇴 RPC (정찰대장 탈퇴 시 가장 먼저 합류한 대원에게 위임)
create or replace function public.leave_scout_party(p_party_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_class_id uuid;
  v_leader_id uuid;
  v_my_role text;
  v_next_leader_id uuid;
  v_remaining integer := 0;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select sp.class_id, sp.leader_id
    into v_class_id, v_leader_id
  from public.portal_scout_parties sp
  where sp.id = p_party_id
  for update;

  if v_class_id is null then
    raise exception '정찰대를 찾을 수 없습니다.';
  end if;

  select sm.role
    into v_my_role
  from public.portal_scout_members sm
  where sm.party_id = p_party_id
    and sm.user_id = v_uid;

  if v_my_role is null then
    raise exception '소속된 정찰대가 아닙니다.';
  end if;

  delete from public.portal_scout_members
  where party_id = p_party_id
    and user_id = v_uid;

  select count(*)::integer
    into v_remaining
  from public.portal_scout_members sm
  where sm.party_id = p_party_id;

  if (v_my_role = 'leader' or v_leader_id = v_uid) and v_remaining > 0 then
    select sm.user_id
      into v_next_leader_id
    from public.portal_scout_members sm
    where sm.party_id = p_party_id
    order by sm.joined_at asc, sm.id asc
    limit 1;

    if v_next_leader_id is not null then
      update public.portal_scout_members
      set role = 'leader'
      where party_id = p_party_id
        and user_id = v_next_leader_id;

      update public.portal_scout_parties
      set leader_id = v_next_leader_id
      where id = p_party_id;
    end if;
  end if;

  return jsonb_build_object(
    'party_id', p_party_id,
    'class_id', v_class_id,
    'remaining_members', v_remaining,
    'new_leader_id', v_next_leader_id
  );
end;
$$;

revoke all on function public.leave_scout_party(uuid) from public, anon;
grant execute on function public.leave_scout_party(uuid) to authenticated;

-- 7-4) 정찰 기록 작성 RPC (답변 시 지도 조각 +5 자동 적립)
create or replace function public.post_scout_note(
  p_party_id uuid,
  p_note_type text,
  p_title text,
  p_body text,
  p_sea_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_class_id uuid;
  v_note_type text := lower(trim(coalesce(p_note_type, '')));
  v_title text := trim(coalesce(p_title, ''));
  v_body text := trim(coalesce(p_body, ''));
  v_sea_key text := nullif(lower(trim(coalesce(p_sea_key, ''))), '');
  v_is_allowed boolean := false;
  v_author_name text;
  v_note_id uuid;
  v_created_at timestamptz;
  v_awarded_fragments integer := 0;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_note_type not in ('question', 'answer', 'note') then
    raise exception '유효하지 않은 정찰 기록 유형입니다.';
  end if;

  if v_title = '' or v_body = '' then
    raise exception '제목과 내용을 모두 입력해 주세요.';
  end if;

  select sp.class_id
    into v_class_id
  from public.portal_scout_parties sp
  where sp.id = p_party_id;

  if v_class_id is null then
    raise exception '정찰대를 찾을 수 없습니다.';
  end if;

  select (
    public.is_admin()
    or public.is_teacher()
    or exists (
      select 1 from public.portal_scout_members sm
      where sm.party_id = p_party_id and sm.user_id = v_uid
    )
    or exists (
      select 1 from public.class_teachers ct
      where ct.class_id = v_class_id and ct.user_id = v_uid
    )
    or exists (
      select 1 from public.classes c
      where c.id = v_class_id and c.teacher_id = v_uid
    )
  ) into v_is_allowed;

  if not v_is_allowed then
    raise exception '해당 정찰대 소속 대원 또는 원정대장만 정찰 기록을 남길 수 있습니다.';
  end if;

  select coalesce(
    (
      select nullif(trim(sm.display_name), '')
      from public.portal_scout_members sm
      where sm.party_id = p_party_id and sm.user_id = v_uid
      limit 1
    ),
    (
      select nullif(trim(cm.display_name), '')
      from public.class_members cm
      where cm.class_id = v_class_id and cm.user_id = v_uid
      limit 1
    ),
    (
      select coalesce(
        nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
        nullif(split_part(coalesce(u.email, ''), '@', 1), '')
      )
      from auth.users u
      where u.id = v_uid
    ),
    '탐험가'
  ) into v_author_name;

  insert into public.portal_scout_notes (
    party_id, class_id, author_id, author_name, note_type, sea_key, title, body
  )
  values (
    p_party_id, v_class_id, v_uid, v_author_name, v_note_type, v_sea_key, v_title, v_body
  )
  returning id, created_at into v_note_id, v_created_at;

  if v_note_type = 'answer' then
    v_awarded_fragments := 5;
    insert into public.portal_scout_fragments (
      party_id, class_id, user_id, sea_key, source_type, fragments, reason
    )
    values (
      p_party_id,
      v_class_id,
      v_uid,
      v_sea_key,
      'answer',
      v_awarded_fragments,
      '정찰 기록 질문 답변: ' || left(v_title, 80)
    );
  end if;

  return jsonb_build_object(
    'note_id', v_note_id,
    'party_id', p_party_id,
    'class_id', v_class_id,
    'note_type', v_note_type,
    'sea_key', v_sea_key,
    'awarded_fragments', v_awarded_fragments,
    'created_at', v_created_at
  );
end;
$$;

revoke all on function public.post_scout_note(uuid, text, text, text, text) from public, anon;
grant execute on function public.post_scout_note(uuid, text, text, text, text) to authenticated;

-- 7-5) 원정대 내부 정찰대 리그 통합 조회 RPC (STABLE)
create or replace function public.get_expedition_scout_league(p_class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_is_allowed boolean := false;
  v_parties jsonb := '[]'::jsonb;
  v_notes jsonb := '[]'::jsonb;
  v_duels jsonb := '[]'::jsonb;
  v_sea_pioneers jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select (
    public.is_admin()
    or public.is_teacher()
    or public.is_member_of(p_class_id)
    or exists (
      select 1 from public.class_teachers ct
      where ct.class_id = p_class_id and ct.user_id = v_uid
    )
    or exists (
      select 1 from public.classes c
      where c.id = p_class_id and c.teacher_id = v_uid
    )
  ) into v_is_allowed;

  if not v_is_allowed then
    raise exception '해당 원정대 소속 대원만 정찰대 리그를 조회할 수 있습니다.';
  end if;

  -- 정찰대 목록 + 인원/총합/1인 평균/멤버/해역별 합계/내 정찰대 여부
  with party_members as (
    select
      sm.party_id,
      count(*)::integer as member_count,
      bool_or(sm.user_id = v_uid) as is_my_party,
      jsonb_agg(
        jsonb_build_object(
          'user_id', sm.user_id,
          'display_name', sm.display_name,
          'role', sm.role,
          'joined_at', sm.joined_at
        )
        order by case when sm.role = 'leader' then 0 else 1 end, sm.joined_at asc
      ) as members
    from public.portal_scout_members sm
    where sm.class_id = p_class_id
    group by sm.party_id
  ),
  party_frags as (
    select
      sf.party_id,
      coalesce(sum(sf.fragments), 0)::integer as total_fragments
    from public.portal_scout_fragments sf
    where sf.class_id = p_class_id
    group by sf.party_id
  ),
  party_sea_frags as (
    select
      sf.party_id,
      jsonb_object_agg(sf.sea_key, sf.sea_total) as sea_totals
    from (
      select
        party_id,
        sea_key,
        coalesce(sum(fragments), 0)::integer as sea_total
      from public.portal_scout_fragments
      where class_id = p_class_id
        and sea_key is not null
      group by party_id, sea_key
    ) sf
    group by sf.party_id
  ),
  party_rows as (
    select
      sp.id,
      sp.class_id,
      sp.name,
      sp.leader_id,
      sp.crest,
      sp.color,
      sp.motto,
      sp.created_at,
      sp.updated_at,
      coalesce(pm.member_count, 0) as member_count,
      coalesce(pf.total_fragments, 0) as total_fragments,
      case
        when coalesce(pm.member_count, 0) > 0
          then round(coalesce(pf.total_fragments, 0)::numeric / pm.member_count::numeric, 1)
        else 0::numeric
      end as avg_fragments,
      coalesce(pm.members, '[]'::jsonb) as members,
      coalesce(psf.sea_totals, '{}'::jsonb) as sea_totals,
      coalesce(pm.is_my_party, false) as is_my_party
    from public.portal_scout_parties sp
    left join party_members pm on pm.party_id = sp.id
    left join party_frags pf on pf.party_id = sp.id
    left join party_sea_frags psf on psf.party_id = sp.id
    where sp.class_id = p_class_id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', pr.id,
        'class_id', pr.class_id,
        'name', pr.name,
        'leader_id', pr.leader_id,
        'crest', pr.crest,
        'color', pr.color,
        'motto', pr.motto,
        'member_count', pr.member_count,
        'total_fragments', pr.total_fragments,
        'avg_fragments', pr.avg_fragments,
        'members', pr.members,
        'sea_totals', pr.sea_totals,
        'is_my_party', pr.is_my_party,
        'created_at', pr.created_at,
        'updated_at', pr.updated_at
      )
      order by pr.avg_fragments desc, pr.total_fragments desc, pr.created_at asc
    ),
    '[]'::jsonb
  )
    into v_parties
  from party_rows pr;

  -- 최신 정찰 기록 (최대 50건)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'party_id', n.party_id,
        'party_name', n.party_name,
        'class_id', n.class_id,
        'author_id', n.author_id,
        'author_name', n.author_name,
        'note_type', n.note_type,
        'sea_key', n.sea_key,
        'title', n.title,
        'body', n.body,
        'created_at', n.created_at
      )
      order by n.created_at desc
    ),
    '[]'::jsonb
  )
    into v_notes
  from (
    select
      sn.id,
      sn.party_id,
      sp.name as party_name,
      sn.class_id,
      sn.author_id,
      sn.author_name,
      sn.note_type,
      sn.sea_key,
      sn.title,
      sn.body,
      sn.created_at
    from public.portal_scout_notes sn
    join public.portal_scout_parties sp on sp.id = sn.party_id
    where sn.class_id = p_class_id
    order by sn.created_at desc
    limit 50
  ) n;

  -- 정찰 대결 목록
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'class_id', d.class_id,
        'challenger_party_id', d.challenger_party_id,
        'challenger_party_name', cp.name,
        'opponent_party_id', d.opponent_party_id,
        'opponent_party_name', op.name,
        'quest_set_title', d.quest_set_title,
        'stake_fragments', d.stake_fragments,
        'status', d.status,
        'winner_party_id', d.winner_party_id,
        'created_by', d.created_by,
        'created_at', d.created_at,
        'completed_at', d.completed_at
      )
      order by d.created_at desc
    ),
    '[]'::jsonb
  )
    into v_duels
  from public.portal_scout_duels d
  join public.portal_scout_parties cp on cp.id = d.challenger_party_id
  join public.portal_scout_parties op on op.id = d.opponent_party_id
  where d.class_id = p_class_id;

  -- 해역 개척전 (해역별 지도 조각 1위 정찰대)
  with sea_ranked as (
    select
      sf.sea_key,
      sf.party_id,
      sp.name as party_name,
      sp.crest,
      sp.color,
      sum(sf.fragments)::integer as fragments,
      row_number() over (
        partition by sf.sea_key
        order by sum(sf.fragments) desc, sp.created_at asc
      ) as rn
    from public.portal_scout_fragments sf
    join public.portal_scout_parties sp on sp.id = sf.party_id
    where sf.class_id = p_class_id
      and sf.sea_key is not null
    group by sf.sea_key, sf.party_id, sp.name, sp.crest, sp.color, sp.created_at
    having sum(sf.fragments) > 0
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'sea_key', sr.sea_key,
        'party_id', sr.party_id,
        'party_name', sr.party_name,
        'crest', sr.crest,
        'color', sr.color,
        'fragments', sr.fragments
      )
      order by sr.sea_key asc
    ),
    '[]'::jsonb
  )
    into v_sea_pioneers
  from sea_ranked sr
  where sr.rn = 1;

  return jsonb_build_object(
    'parties', v_parties,
    'notes', v_notes,
    'duels', v_duels,
    'sea_pioneers', v_sea_pioneers
  );
end;
$$;

revoke all on function public.get_expedition_scout_league(uuid) from public, anon;
grant execute on function public.get_expedition_scout_league(uuid) to authenticated;
