-- Sutra.fm Batch 4: Academic, Classroom, Institution, Research, Analytics, Moderation, and Vision-Doc Gap Extensions.
-- Extends 0001_init.sql and 0002_social.sql without duplicating existing tables.
--
-- OWNER MODERATOR SETUP:
-- Run this ONE SQL statement in the Supabase SQL Editor (replace the UUID with your auth.users id):
--   insert into public.staff (user_id, role) values ('00000000-0000-0000-0000-000000000000', 'moderator') on conflict (user_id) do update set role = 'moderator';

-- ============================================================================
-- 1. STAFF TABLE & PRIVILEGE / SUSPENSION HELPERS
-- ============================================================================
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'moderator' check (role in ('moderator', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.staff enable row level security;

-- Users may check only whether they themselves are staff; no user write policy exists.
drop policy if exists "staff_select_own" on public.staff;
create policy "staff_select_own"
  on public.staff
  for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_moderator(p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1 from public.staff s
    where s.user_id = p_uid and s.role in ('moderator', 'admin')
  );
$$;

revoke all on function public.is_moderator(uuid) from public;
grant execute on function public.is_moderator(uuid) to anon, authenticated;

create or replace function public.check_is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_moderator(auth.uid());
$$;

revoke all on function public.check_is_moderator() from public;
grant execute on function public.check_is_moderator() to authenticated;

-- ============================================================================
-- 2. EXTEND PROFILES & PUBLIC_PROFILES (ROLE, AFFILIATION, VISIBILITY, SUSPENSION)
-- ============================================================================
alter table public.profiles
  add column if not exists role text not null default 'learner'
    check (role in ('student', 'learner', 'professor', 'researcher')),
  add column if not exists designation text not null default '',
  add column if not exists institution text not null default '',
  add column if not exists department text not null default '',
  add column if not exists specialisation text not null default '',
  add column if not exists verified boolean not null default false,
  add column if not exists profile_visibility text not null default 'public'
    check (profile_visibility in ('public', 'members', 'private')),
  add column if not exists activity_visibility text not null default 'public'
    check (activity_visibility in ('public', 'followers', 'private')),
  add column if not exists favourite_experience_ids text[] not null default '{}',
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text;

alter table public.public_profiles
  add column if not exists role text not null default 'learner',
  add column if not exists designation text not null default '',
  add column if not exists institution text not null default '',
  add column if not exists department text not null default '',
  add column if not exists specialisation text not null default '',
  add column if not exists verified boolean not null default false,
  add column if not exists profile_visibility text not null default 'public',
  add column if not exists activity_visibility text not null default 'public',
  add column if not exists is_suspended boolean not null default false;

create or replace function public.is_user_suspended(p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_uid and p.suspended_at is not null
  );
$$;

revoke all on function public.is_user_suspended(uuid) from public;
grant execute on function public.is_user_suspended(uuid) to anon, authenticated;

create or replace function public.is_not_suspended()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and not public.is_user_suspended(auth.uid());
$$;

revoke all on function public.is_not_suspended() from public;
grant execute on function public.is_not_suspended() to authenticated;

-- Prevent users from setting their own verified flag or clearing their own suspension.
create or replace function public.protect_privileged_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('sutra.allow_privileged_profile_update', true) is distinct from 'on' then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.suspended_at := null;
      new.suspended_reason := null;
    else
      new.verified := old.verified
        and new.role is not distinct from old.role
        and new.designation is not distinct from old.designation
        and new.institution is not distinct from old.institution
        and new.department is not distinct from old.department
        and new.full_name is not distinct from old.full_name;
      new.suspended_at := old.suspended_at;
      new.suspended_reason := old.suspended_reason;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_01_protect_privileged on public.profiles;
create trigger trg_profiles_01_protect_privileged
  before insert or update on public.profiles
  for each row execute function public.protect_privileged_profile_fields();

create or replace function public.sync_public_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.public_profiles (
    id, username, full_name, bio, interests, avatar_url,
    role, designation, institution, department, specialisation,
    verified, profile_visibility, activity_visibility, is_suspended,
    created_at, updated_at
  )
  values (
    new.id,
    new.username,
    coalesce(new.full_name, ''),
    coalesce(new.bio, ''),
    coalesce(new.interests, '{}'),
    new.avatar_url,
    coalesce(new.role, 'learner'),
    coalesce(new.designation, ''),
    coalesce(new.institution, ''),
    coalesce(new.department, ''),
    coalesce(new.specialisation, ''),
    coalesce(new.verified, false),
    coalesce(new.profile_visibility, 'public'),
    coalesce(new.activity_visibility, 'public'),
    new.suspended_at is not null,
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (id) do update set
    username = excluded.username,
    full_name = excluded.full_name,
    bio = excluded.bio,
    interests = excluded.interests,
    avatar_url = excluded.avatar_url,
    role = excluded.role,
    designation = excluded.designation,
    institution = excluded.institution,
    department = excluded.department,
    specialisation = excluded.specialisation,
    verified = excluded.verified,
    profile_visibility = excluded.profile_visibility,
    activity_visibility = excluded.activity_visibility,
    is_suspended = excluded.is_suspended,
    updated_at = now();
  return new;
end;
$$;

-- Backfill new fields on existing public_profiles.
update public.public_profiles pp
set
  role = coalesce(p.role, 'learner'),
  designation = coalesce(p.designation, ''),
  institution = coalesce(p.institution, ''),
  department = coalesce(p.department, ''),
  specialisation = coalesce(p.specialisation, ''),
  verified = coalesce(p.verified, false),
  profile_visibility = coalesce(p.profile_visibility, 'public'),
  activity_visibility = coalesce(p.activity_visibility, 'public'),
  is_suspended = (p.suspended_at is not null)
from public.profiles p
where p.id = pp.id;

drop policy if exists "public_profiles_read_all" on public.public_profiles;
drop policy if exists "public_profiles_read_visible" on public.public_profiles;
create policy "public_profiles_read_visible"
  on public.public_profiles
  for select
  to anon, authenticated
  using (
    auth.uid() = id
    or public.is_moderator()
    or (
      not is_suspended
      and (
        profile_visibility = 'public'
        or (profile_visibility = 'members' and auth.uid() is not null)
      )
    )
  );

-- ============================================================================
-- 3. VERIFICATION REQUESTS (USER CREDENTIAL REVIEW)
-- ============================================================================
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_role text not null default 'professor'
    check (requested_role in ('student', 'learner', 'professor', 'researcher')),
  designation text not null default '',
  institution text not null default '',
  department text not null default '',
  evidence_url text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_note text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.verification_requests enable row level security;

drop policy if exists "verification_requests_select_own_or_mod" on public.verification_requests;
create policy "verification_requests_select_own_or_mod"
  on public.verification_requests
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator());

drop policy if exists "verification_requests_insert_own" on public.verification_requests;
create policy "verification_requests_insert_own"
  on public.verification_requests
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and public.is_not_suspended()
  );

drop policy if exists "verification_requests_delete_pending_own" on public.verification_requests;
create policy "verification_requests_delete_pending_own"
  on public.verification_requests
  for delete
  to authenticated
  using (auth.uid() = user_id and status = 'pending');

create or replace function public.review_verification_request(
  p_request_id uuid,
  p_decision text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  req record;
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision';
  end if;

  select * into req from public.verification_requests where id = p_request_id for update;
  if not found then
    raise exception 'Verification request not found';
  end if;

  update public.verification_requests
  set
    status = p_decision,
    reviewer_note = coalesce(btrim(p_note), ''),
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    updated_at = now()
  where id = p_request_id;

  perform set_config('sutra.allow_privileged_profile_update', 'on', true);
  if p_decision = 'approved' then
    update public.profiles
    set
      verified = true,
      role = coalesce(nullif(btrim(req.requested_role), ''), role),
      designation = case when btrim(req.designation) <> '' then btrim(req.designation) else designation end,
      institution = case when btrim(req.institution) <> '' then btrim(req.institution) else institution end,
      department = case when btrim(req.department) <> '' then btrim(req.department) else department end,
      updated_at = now()
    where id = req.user_id;
  end if;
end;
$$;

revoke all on function public.review_verification_request(uuid, text, text) from public;
grant execute on function public.review_verification_request(uuid, text, text) to authenticated;

-- ============================================================================
-- 4. EXTEND PUBLICATIONS (RESEARCH METADATA, REMOVAL, SPAM LIMITS)
-- ============================================================================
alter table public.publications
  add column if not exists authors text[] not null default '{}',
  add column if not exists abstract text not null default '',
  add column if not exists publication_year integer,
  add column if not exists subject text not null default '',
  add column if not exists institution_name text not null default '',
  add column if not exists keywords text[] not null default '{}',
  add column if not exists source_url text not null default '',
  add column if not exists access_note text not null default '',
  add column if not exists removed_at timestamptz,
  add column if not exists removed_reason text;

create index if not exists publications_research_idx
  on public.publications (content_type, publication_year desc)
  where visibility = 'public' and removed_at is null;

create or replace function public.can_publish_now(p_lesson_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    exists (select 1 from public.publications e where e.owner_id = auth.uid() and e.lesson_id = p_lesson_id)
    or (select count(*) from public.publications p
    where p.owner_id = auth.uid()
      and p.created_at > now() - interval '10 minutes'
  ) < 5);
$$;

revoke all on function public.can_publish_now(text) from public;
grant execute on function public.can_publish_now(text) to authenticated;

create or replace function public.can_comment_now()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    select count(*) from public.publication_comments c
    where c.user_id = auth.uid()
      and c.created_at > now() - interval '5 minutes'
  ) < 15;
$$;

revoke all on function public.can_comment_now() from public;
grant execute on function public.can_comment_now() to authenticated;

drop policy if exists "publications_select_public_or_owner" on public.publications;
create policy "publications_select_public_or_owner"
  on public.publications
  for select
  to anon, authenticated
  using (
    auth.uid() = owner_id
    or public.is_moderator()
    or (
      removed_at is null
      and not public.is_user_suspended(owner_id)
      and visibility = 'public'
    )
  );

drop policy if exists "publications_owner_insert" on public.publications;
create policy "publications_owner_insert"
  on public.publications
  for insert
  to authenticated
  with check (
    auth.uid() = owner_id
    and public.is_not_suspended()
    and public.can_publish_now(lesson_id)
  );

drop policy if exists "publications_owner_update" on public.publications;
create policy "publications_owner_update"
  on public.publications
  for update
  to authenticated
  using (auth.uid() = owner_id and public.is_not_suspended())
  with check (auth.uid() = owner_id and public.is_not_suspended());

drop policy if exists "comments_insert_allowed" on public.publication_comments;
create policy "comments_insert_allowed"
  on public.publication_comments
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.is_not_suspended()
    and public.can_comment_now()
    and public.publication_allows(publication_id, 'comment')
  );

drop policy if exists "reactions_insert_own" on public.publication_reactions;
create policy "reactions_insert_own"
  on public.publication_reactions
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.is_not_suspended()
    and public.publication_allows(publication_id, 'react')
  );

drop policy if exists "saves_insert_allowed" on public.publication_saves;
create policy "saves_insert_allowed"
  on public.publication_saves
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.is_not_suspended()
    and public.publication_allows(publication_id, 'save')
  );

-- Protect publication removal fields from owner self-clearing
create or replace function public.protect_publication_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('sutra.allow_privileged_pub_update', true) is distinct from 'on' then
    if tg_op = 'INSERT' then
      new.removed_at := null;
      new.removed_reason := null;
    else
      new.removed_at := old.removed_at;
      new.removed_reason := old.removed_reason;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_publications_protect_mod on public.publications;
create trigger trg_publications_protect_mod
  before insert or update on public.publications
  for each row execute function public.protect_publication_moderation_fields();

-- ============================================================================
-- 5. EXTEND COLLECTIONS (COVER, VISIBILITY, ORDERING, SHARE BY SLUG)
-- ============================================================================
alter table public.collections
  add column if not exists cover_variant text not null default 'editorial',
  add column if not exists cover_accent text not null default '#3478F6',
  add column if not exists visibility text not null default 'public'
    check (visibility in ('private', 'unlisted', 'public'));

update public.collections
set visibility = case when is_public then 'public' else 'private' end;

create or replace function public.sync_collection_visibility()
returns trigger
language plpgsql
as $$
begin
  if new.visibility is not null then
    new.is_public := (new.visibility = 'public');
  else
    new.visibility := case when coalesce(new.is_public, true) then 'public' else 'private' end;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_collections_sync_vis on public.collections;
create trigger trg_collections_sync_vis
  before insert or update on public.collections
  for each row execute function public.sync_collection_visibility();

drop policy if exists "collections_select_public_or_owner" on public.collections;
create policy "collections_select_public_or_owner"
  on public.collections
  for select
  to anon, authenticated
  using (
    auth.uid() = owner_id
    or (visibility = 'public' and not public.is_user_suspended(owner_id))
  );

drop policy if exists "collections_owner_insert" on public.collections;
create policy "collections_owner_insert"
  on public.collections
  for insert
  to authenticated
  with check (auth.uid() = owner_id and public.is_not_suspended());

drop policy if exists "collections_owner_update" on public.collections;
create policy "collections_owner_update"
  on public.collections
  for update
  to authenticated
  using (auth.uid() = owner_id and public.is_not_suspended())
  with check (auth.uid() = owner_id and public.is_not_suspended());

create or replace function public.get_collection_by_slug(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  col record;
  curator record;
  items_json jsonb;
begin
  select * into col
  from public.collections
  where slug = p_slug
    and (
      owner_id = uid
      or public.is_moderator()
      or (visibility in ('public', 'unlisted') and not public.is_user_suspended(owner_id))
    )
  limit 1;

  if not found then
    return null;
  end if;

  select id, username, full_name, role, institution, verified, avatar_url
  into curator
  from public.public_profiles
  where id = col.owner_id
  limit 1;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'publication_id', p.id,
        'slug', p.slug,
        'title', p.title,
        'description', p.description,
        'content_type', p.content_type,
        'category', p.category,
        'language', p.language,
        'duration_label', p.duration_label,
        'position', ci.position,
        'author_name', coalesce(pp.full_name, 'Sutra.fm Learner'),
        'author_username', coalesce(pp.username, '')
      )
      order by ci.position asc, ci.added_at asc
    ),
    '[]'::jsonb
  )
  into items_json
  from public.collection_items ci
  join public.publications p on p.id = ci.publication_id
  left join public.public_profiles pp on pp.id = p.owner_id
  where ci.collection_id = col.id
    and p.removed_at is null
    and (p.visibility in ('public', 'unlisted') or p.owner_id = uid);

  return jsonb_build_object(
    'id', col.id,
    'owner_id', col.owner_id,
    'slug', col.slug,
    'title', col.title,
    'description', col.description,
    'category', col.category,
    'cover_variant', col.cover_variant,
    'cover_accent', col.cover_accent,
    'visibility', col.visibility,
    'is_public', col.is_public,
    'created_at', col.created_at,
    'updated_at', col.updated_at,
    'curator', jsonb_build_object(
      'id', coalesce(curator.id, col.owner_id),
      'username', coalesce(curator.username, ''),
      'full_name', coalesce(curator.full_name, 'Sutra.fm Learner'),
      'role', coalesce(curator.role, 'learner'),
      'institution', coalesce(curator.institution, ''),
      'verified', coalesce(curator.verified, false),
      'avatar_url', curator.avatar_url
    ),
    'items', items_json
  );
end;
$$;

revoke all on function public.get_collection_by_slug(text) from public;
grant execute on function public.get_collection_by_slug(text) to anon, authenticated;

-- ============================================================================
-- 6. INSTITUTIONS (DEPARTMENTS, MEMBERSHIPS WITH APPROVAL, RESOURCE LIBRARY)
-- ============================================================================
create table if not exists public.institutions (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null check (char_length(trim(name)) between 2 and 160),
  description text not null default '',
  location text not null default '',
  website text not null default '',
  departments text[] not null default '{}',
  verified boolean not null default false,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.institution_members (
  institution_id uuid not null references public.institutions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'faculty', 'student', 'member')),
  department text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (institution_id, user_id)
);

create table if not exists public.institution_resources (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete cascade,
  department text not null default '',
  added_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (institution_id, publication_id)
);

alter table public.institutions enable row level security;
alter table public.institution_members enable row level security;
alter table public.institution_resources enable row level security;

create or replace function public.protect_institution_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('sutra.allow_privileged_inst_update', true) is distinct from 'on' then
    if tg_op = 'INSERT' then
      new.verified := false;
    else
      new.verified := old.verified
        and new.name is not distinct from old.name
        and new.website is not distinct from old.website;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_institutions_protect_verified on public.institutions;
create trigger trg_institutions_protect_verified
  before insert or update on public.institutions
  for each row execute function public.protect_institution_verified();

create or replace function public.handle_new_institution()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.institution_members (institution_id, user_id, role, status)
  values (new.id, new.created_by, 'admin', 'approved')
  on conflict (institution_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_institutions_add_creator_admin on public.institutions;
create trigger trg_institutions_add_creator_admin
  after insert on public.institutions
  for each row execute function public.handle_new_institution();

create or replace function public.is_institution_admin(p_inst_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1 from public.institution_members im
    where im.institution_id = p_inst_id
      and im.user_id = p_uid
      and im.role = 'admin'
      and im.status = 'approved'
  );
$$;

revoke all on function public.is_institution_admin(uuid, uuid) from public;
grant execute on function public.is_institution_admin(uuid, uuid) to anon, authenticated;

create or replace function public.is_institution_member(p_inst_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1 from public.institution_members im
    where im.institution_id = p_inst_id
      and im.user_id = p_uid
      and im.status = 'approved'
  );
$$;

revoke all on function public.is_institution_member(uuid, uuid) from public;
grant execute on function public.is_institution_member(uuid, uuid) to anon, authenticated;

drop policy if exists "institutions_select_all" on public.institutions;
create policy "institutions_select_all"
  on public.institutions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "institutions_insert_own" on public.institutions;
create policy "institutions_insert_own"
  on public.institutions
  for insert
  to authenticated
  with check (
    auth.uid() = created_by
    and verified = false
    and public.is_not_suspended()
  );

drop policy if exists "institutions_update_admin" on public.institutions;
create policy "institutions_update_admin"
  on public.institutions
  for update
  to authenticated
  using (public.is_institution_admin(id) and public.is_not_suspended())
  with check (public.is_institution_admin(id) and public.is_not_suspended());

drop policy if exists "institution_members_select_visible" on public.institution_members;
create policy "institution_members_select_visible"
  on public.institution_members
  for select
  to anon, authenticated
  using (
    status = 'approved'
    or auth.uid() = user_id
    or public.is_institution_admin(institution_id)
  );

drop policy if exists "institution_members_insert_request" on public.institution_members;
create policy "institution_members_insert_request"
  on public.institution_members
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and role in ('faculty', 'student', 'member')
    and public.is_not_suspended()
  );

drop policy if exists "institution_members_update_admin" on public.institution_members;
create policy "institution_members_update_admin"
  on public.institution_members
  for update
  to authenticated
  using (public.is_institution_admin(institution_id) and public.is_not_suspended())
  with check (public.is_institution_admin(institution_id) and public.is_not_suspended());

drop policy if exists "institution_members_delete_self_or_admin" on public.institution_members;
create policy "institution_members_delete_self_or_admin"
  on public.institution_members
  for delete
  to authenticated
  using (auth.uid() = user_id or public.is_institution_admin(institution_id));

drop policy if exists "institution_resources_select_all" on public.institution_resources;
create policy "institution_resources_select_all"
  on public.institution_resources
  for select
  to anon, authenticated
  using (true);

drop policy if exists "institution_resources_insert_member" on public.institution_resources;
create policy "institution_resources_insert_member"
  on public.institution_resources
  for insert
  to authenticated
  with check (
    auth.uid() = added_by
    and public.is_institution_member(institution_id)
    and public.is_not_suspended()
  );

drop policy if exists "institution_resources_delete_owner_or_admin" on public.institution_resources;
create policy "institution_resources_delete_owner_or_admin"
  on public.institution_resources
  for delete
  to authenticated
  using (auth.uid() = added_by or public.is_institution_admin(institution_id));

create or replace function public.verify_institution(p_institution_id uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;

  perform set_config('sutra.allow_privileged_inst_update', 'on', true);
  update public.institutions
  set verified = p_verified, updated_at = now()
  where id = p_institution_id;
end;
$$;

revoke all on function public.verify_institution(uuid, boolean) from public;
grant execute on function public.verify_institution(uuid, boolean) to authenticated;

-- ============================================================================
-- 7. CLASSROOMS (PRIVATE JOIN CODES, CONSENT ON JOIN, ASSIGNMENTS, SUBMISSIONS)
-- ============================================================================
create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 140),
  description text not null default '',
  subject text not null default 'General Knowledge',
  join_code text unique not null,
  institution_id uuid references public.institutions(id) on delete set null,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.classroom_members (
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('teacher', 'student')),
  consent_acknowledged boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (classroom_id, user_id)
);

create table if not exists public.classroom_resources (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  publication_id uuid references public.publications(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  note text not null default '',
  external_url text not null default '',
  added_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.classroom_assignments (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  publication_id uuid references public.publications(id) on delete set null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  instructions text not null default '',
  due_at timestamptz,
  has_quiz boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.classroom_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.classroom_assignments(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'completed' check (status in ('in_progress', 'completed')),
  listen_progress integer not null default 0 check (listen_progress between 0 and 100),
  quiz_score integer,
  quiz_total integer,
  note text not null default '',
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

alter table public.classrooms enable row level security;
alter table public.classroom_members enable row level security;
alter table public.classroom_resources enable row level security;
alter table public.classroom_assignments enable row level security;
alter table public.classroom_submissions enable row level security;

create or replace function public.is_classroom_teacher(p_classroom_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1 from public.classrooms c
    where c.id = p_classroom_id and c.teacher_id = p_uid
  );
$$;

revoke all on function public.is_classroom_teacher(uuid, uuid) from public;
grant execute on function public.is_classroom_teacher(uuid, uuid) to authenticated;

create or replace function public.is_classroom_member(p_classroom_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1 from public.classroom_members cm
    where cm.classroom_id = p_classroom_id and cm.user_id = p_uid
  );
$$;

revoke all on function public.is_classroom_member(uuid, uuid) from public;
grant execute on function public.is_classroom_member(uuid, uuid) to authenticated;

create or replace function public.is_assignment_teacher(p_assignment_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1
    from public.classroom_assignments a
    join public.classrooms c on c.id = a.classroom_id
    where a.id = p_assignment_id and c.teacher_id = p_uid
  );
$$;

revoke all on function public.is_assignment_teacher(uuid, uuid) from public;
grant execute on function public.is_assignment_teacher(uuid, uuid) to authenticated;

create or replace function public.can_submit_assignment(p_assignment_id uuid, p_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_uid is not null and exists (
    select 1
    from public.classroom_assignments a
    join public.classroom_members cm on cm.classroom_id = a.classroom_id
    where a.id = p_assignment_id and cm.user_id = p_uid
  );
$$;

revoke all on function public.can_submit_assignment(uuid, uuid) from public;
grant execute on function public.can_submit_assignment(uuid, uuid) to authenticated;

-- Classrooms are NEVER publicly listable (so join_code stays private).
drop policy if exists "classrooms_select_member_or_teacher" on public.classrooms;
create policy "classrooms_select_member_or_teacher"
  on public.classrooms
  for select
  to authenticated
  using (auth.uid() = teacher_id or public.is_classroom_member(id));

drop policy if exists "classrooms_insert_teacher" on public.classrooms;
create policy "classrooms_insert_teacher"
  on public.classrooms
  for insert
  to authenticated
  with check (auth.uid() = teacher_id and public.is_not_suspended());

drop policy if exists "classrooms_update_teacher" on public.classrooms;
create policy "classrooms_update_teacher"
  on public.classrooms
  for update
  to authenticated
  using (auth.uid() = teacher_id and public.is_not_suspended())
  with check (auth.uid() = teacher_id and public.is_not_suspended());

drop policy if exists "classrooms_delete_teacher" on public.classrooms;
create policy "classrooms_delete_teacher"
  on public.classrooms
  for delete
  to authenticated
  using (auth.uid() = teacher_id and public.is_not_suspended());

drop policy if exists "classroom_members_select_self_or_teacher" on public.classroom_members;
create policy "classroom_members_select_self_or_teacher"
  on public.classroom_members
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_classroom_teacher(classroom_id));

drop policy if exists "classroom_members_delete_self_or_teacher" on public.classroom_members;
create policy "classroom_members_delete_self_or_teacher"
  on public.classroom_members
  for delete
  to authenticated
  using (
    (auth.uid() = user_id and role = 'student')
    or public.is_classroom_teacher(classroom_id)
  );

drop policy if exists "classroom_resources_select_member" on public.classroom_resources;
create policy "classroom_resources_select_member"
  on public.classroom_resources
  for select
  to authenticated
  using (public.is_classroom_teacher(classroom_id) or public.is_classroom_member(classroom_id));

drop policy if exists "classroom_resources_write_teacher" on public.classroom_resources;
create policy "classroom_resources_write_teacher"
  on public.classroom_resources
  for all
  to authenticated
  using (public.is_classroom_teacher(classroom_id) and public.is_not_suspended())
  with check (public.is_classroom_teacher(classroom_id) and public.is_not_suspended());

drop policy if exists "classroom_assignments_select_member" on public.classroom_assignments;
create policy "classroom_assignments_select_member"
  on public.classroom_assignments
  for select
  to authenticated
  using (public.is_classroom_teacher(classroom_id) or public.is_classroom_member(classroom_id));

drop policy if exists "classroom_assignments_write_teacher" on public.classroom_assignments;
create policy "classroom_assignments_write_teacher"
  on public.classroom_assignments
  for all
  to authenticated
  using (public.is_classroom_teacher(classroom_id) and public.is_not_suspended())
  with check (public.is_classroom_teacher(classroom_id) and public.is_not_suspended());

drop policy if exists "classroom_submissions_select_self_or_teacher" on public.classroom_submissions;
create policy "classroom_submissions_select_self_or_teacher"
  on public.classroom_submissions
  for select
  to authenticated
  using (auth.uid() = student_id or public.is_assignment_teacher(assignment_id));

drop policy if exists "classroom_submissions_insert_student" on public.classroom_submissions;
create policy "classroom_submissions_insert_student"
  on public.classroom_submissions
  for insert
  to authenticated
  with check (
    auth.uid() = student_id
    and public.is_not_suspended()
    and public.can_submit_assignment(assignment_id)
  );

drop policy if exists "classroom_submissions_update_student" on public.classroom_submissions;
create policy "classroom_submissions_update_student"
  on public.classroom_submissions
  for update
  to authenticated
  using (auth.uid() = student_id and public.is_not_suspended())
  with check (auth.uid() = student_id and public.is_not_suspended());

-- Join code lookup & enrollment RPCs (codes are never listable).
create or replace function public.preview_classroom_by_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cls record;
  teacher_prof record;
  member_cnt integer := 0;
  already boolean := false;
begin
  if uid is null then
    raise exception 'Sign in to join a classroom';
  end if;

  select id, teacher_id, title, description, subject, archived
  into cls
  from public.classrooms
  where upper(join_code) = upper(btrim(coalesce(p_code, '')))
    and not archived
  limit 1;

  if not found then
    return null;
  end if;

  select full_name, username, designation, institution, verified
  into teacher_prof
  from public.public_profiles
  where id = cls.teacher_id
  limit 1;

  select count(*)::int into member_cnt
  from public.classroom_members
  where classroom_id = cls.id;

  select exists (
    select 1 from public.classroom_members
    where classroom_id = cls.id and user_id = uid
  ) or cls.teacher_id = uid
  into already;

  return jsonb_build_object(
    'id', cls.id,
    'title', cls.title,
    'description', cls.description,
    'subject', cls.subject,
    'teacher_name', coalesce(teacher_prof.full_name, 'Instructor'),
    'teacher_username', coalesce(teacher_prof.username, ''),
    'teacher_institution', coalesce(teacher_prof.institution, ''),
    'teacher_verified', coalesce(teacher_prof.verified, false),
    'member_count', member_cnt,
    'already_member', already
  );
end;
$$;

revoke all on function public.preview_classroom_by_code(text) from public;
grant execute on function public.preview_classroom_by_code(text) to authenticated;

create or replace function public.join_classroom_by_code(p_code text, p_consent boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cls record;
begin
  if uid is null then
    raise exception 'Sign in required';
  end if;
  if not public.is_not_suspended() then
    raise exception 'Suspended accounts cannot join classrooms';
  end if;
  if not coalesce(p_consent, false) then
    raise exception 'Please acknowledge that the teacher will see your assignment completion and scores';
  end if;

  select id, teacher_id, title, subject
  into cls
  from public.classrooms
  where upper(join_code) = upper(btrim(coalesce(p_code, '')))
    and not archived
  limit 1;

  if not found then
    raise exception 'Classroom code not found';
  end if;

  if cls.teacher_id = uid then
    return jsonb_build_object('classroom_id', cls.id, 'title', cls.title, 'role', 'teacher');
  end if;

  insert into public.classroom_members (classroom_id, user_id, role, consent_acknowledged)
  values (cls.id, uid, 'student', true)
  on conflict (classroom_id, user_id) do nothing;

  return jsonb_build_object('classroom_id', cls.id, 'title', cls.title, 'role', 'student');
end;
$$;

revoke all on function public.join_classroom_by_code(text, boolean) from public;
grant execute on function public.join_classroom_by_code(text, boolean) to authenticated;

-- Returns classroom detail for members/teachers (hides join_code from students; exposes roster only to teacher).
create or replace function public.get_classroom_overview(p_classroom_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  cls record;
  is_teacher boolean := false;
  teacher_prof record;
  roster_json jsonb := '[]'::jsonb;
  resources_json jsonb := '[]'::jsonb;
  assignments_json jsonb := '[]'::jsonb;
  submissions_json jsonb := '[]'::jsonb;
begin
  if uid is null then
    return null;
  end if;

  select * into cls
  from public.classrooms
  where id = p_classroom_id
    and (teacher_id = uid or public.is_classroom_member(id, uid))
  limit 1;

  if not found then
    return null;
  end if;

  is_teacher := (cls.teacher_id = uid);

  select id, username, full_name, designation, institution, verified
  into teacher_prof
  from public.public_profiles
  where id = cls.teacher_id
  limit 1;

  if is_teacher then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', cm.user_id,
          'role', cm.role,
          'joined_at', cm.joined_at,
          'full_name', coalesce(pp.full_name, 'Student'),
          'username', coalesce(pp.username, '')
        )
        order by cm.joined_at asc
      ),
      '[]'::jsonb
    )
    into roster_json
    from public.classroom_members cm
    left join public.public_profiles pp on pp.id = cm.user_id
    where cm.classroom_id = cls.id;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'publication_id', r.publication_id,
        'publication_slug', p.slug,
        'title', r.title,
        'note', r.note,
        'external_url', r.external_url,
        'created_at', r.created_at
      )
      order by r.created_at desc
    ),
    '[]'::jsonb
  )
  into resources_json
  from public.classroom_resources r
  left join public.publications p on p.id = r.publication_id
    and p.removed_at is null and (p.visibility <> 'private' or p.owner_id = cls.teacher_id)
  where r.classroom_id = cls.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'publication_id', a.publication_id,
        'publication_slug', p.slug,
        'publication_title', p.title,
        'title', a.title,
        'instructions', a.instructions,
        'due_at', a.due_at,
        'has_quiz', a.has_quiz,
        'created_at', a.created_at
      )
      order by coalesce(a.due_at, a.created_at) asc
    ),
    '[]'::jsonb
  )
  into assignments_json
  from public.classroom_assignments a
  left join public.publications p on p.id = a.publication_id
    and p.removed_at is null and (p.visibility <> 'private' or p.owner_id = cls.teacher_id)
  where a.classroom_id = cls.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'assignment_id', s.assignment_id,
        'student_id', s.student_id,
        'student_name', coalesce(pp.full_name, 'Student'),
        'student_username', coalesce(pp.username, ''),
        'status', s.status,
        'listen_progress', s.listen_progress,
        'quiz_score', s.quiz_score,
        'quiz_total', s.quiz_total,
        'note', s.note,
        'submitted_at', s.submitted_at,
        'updated_at', s.updated_at
      )
    ),
    '[]'::jsonb
  )
  into submissions_json
  from public.classroom_submissions s
  join public.classroom_assignments a on a.id = s.assignment_id
  left join public.public_profiles pp on pp.id = s.student_id
  where a.classroom_id = cls.id
    and (is_teacher or s.student_id = uid);

  return jsonb_build_object(
    'id', cls.id,
    'teacher_id', cls.teacher_id,
    'title', cls.title,
    'description', cls.description,
    'subject', cls.subject,
    'join_code', case when is_teacher then cls.join_code else null end,
    'is_teacher', is_teacher,
    'created_at', cls.created_at,
    'teacher', jsonb_build_object(
      'id', cls.teacher_id,
      'username', coalesce(teacher_prof.username, ''),
      'full_name', coalesce(teacher_prof.full_name, 'Instructor'),
      'designation', coalesce(teacher_prof.designation, ''),
      'institution', coalesce(teacher_prof.institution, ''),
      'verified', coalesce(teacher_prof.verified, false)
    ),
    'roster', roster_json,
    'resources', resources_json,
    'assignments', assignments_json,
    'submissions', submissions_json
  );
end;
$$;

revoke all on function public.get_classroom_overview(uuid) from public;
grant execute on function public.get_classroom_overview(uuid) to authenticated;

-- ============================================================================
-- 8. PRIVACY-SAFE ANALYTICS (AGGREGATES ONLY, MIN 5 RESPONDENTS FOR AVERAGES)
-- ============================================================================
create table if not exists public.publication_events (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null references public.publications(id) on delete cascade,
  event_type text not null
    check (event_type in ('view', 'listen_start', 'listen_complete', 'quiz_attempt', 'share')),
  actor_key text not null,
  score_pct numeric check (score_pct is null or (score_pct >= 0 and score_pct <= 100)),
  created_at timestamptz not null default now()
);

create index if not exists publication_events_pub_idx
  on public.publication_events (publication_id, event_type, created_at desc);

create index if not exists publication_events_actor_idx
  on public.publication_events (actor_key, created_at desc);

-- Intentionally NO user select/insert/update/delete policies: owners never see who did what.
alter table public.publication_events enable row level security;

create or replace function public.record_publication_event(
  p_publication_id uuid,
  p_event_type text,
  p_actor_token text default null,
  p_score_pct numeric default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_actor text;
  v_recent_same integer := 0;
  v_recent_total integer := 0;
  pub_ok boolean := false;
begin
  if p_event_type not in ('view', 'listen_start', 'listen_complete', 'quiz_attempt', 'share') then
    raise exception 'Invalid event type';
  end if;

  select exists (
    select 1 from public.publications p
    where p.id = p_publication_id
      and p.removed_at is null
      and (
        p.owner_id = uid
        or p.visibility in ('public', 'unlisted')
        or exists (
          select 1 from public.classroom_assignments a
          join public.classrooms c on c.id = a.classroom_id
          where a.publication_id = p.id and c.teacher_id = p.owner_id and public.is_classroom_member(a.classroom_id, uid)
        )
        or exists (
          select 1 from public.classroom_resources r
          join public.classrooms c on c.id = r.classroom_id
          where r.publication_id = p.id and c.teacher_id = p.owner_id and public.is_classroom_member(r.classroom_id, uid)
        )
      )
  ) into pub_ok;

  if not pub_ok then
    return;
  end if;

  v_actor := case
    when uid is not null then 'u:' || md5(uid::text)
    else 'a:' || md5(coalesce(nullif(btrim(p_actor_token), ''), 'anonymous'))
  end;

  -- Global per-actor burst rate limit (max 60 events per 10 minutes).
  select count(*)::int into v_recent_total
  from public.publication_events
  where actor_key = v_actor and created_at > now() - interval '10 minutes';

  if v_recent_total >= 60 then
    return;
  end if;

  -- Per-publication dedup/cooldown window.
  if p_event_type in ('view', 'listen_start') then
    select count(*)::int into v_recent_same
    from public.publication_events
    where publication_id = p_publication_id
      and actor_key = v_actor
      and event_type = p_event_type
      and created_at > now() - interval '10 minutes';
    if v_recent_same >= 1 then
      return;
    end if;
  else
    select count(*)::int into v_recent_same
    from public.publication_events
    where publication_id = p_publication_id
      and actor_key = v_actor
      and event_type = p_event_type
      and created_at > now() - interval '1 hour';
    if v_recent_same >= 5 then
      return;
    end if;
  end if;

  insert into public.publication_events (publication_id, event_type, actor_key, score_pct)
  values (
    p_publication_id,
    p_event_type,
    v_actor,
    case when p_event_type = 'quiz_attempt' and p_score_pct is not null
         then greatest(0, least(100, p_score_pct))
         else null end
  );
end;
$$;

revoke all on function public.record_publication_event(uuid, text, text, numeric) from public;
grant execute on function public.record_publication_event(uuid, text, text, numeric) to anon, authenticated;

-- Owner reads aggregates only. Averages are NULL whenever fewer than 5 unique people participated.
create or replace function public.get_publication_analytics(p_publication_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rows_json jsonb;
  totals_json jsonb;
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;

  with my_pubs as (
    select p.id, p.title, p.slug, p.content_type, p.visibility, p.created_at
    from public.publications p
    where p.owner_id = uid
      and (p_publication_id is null or p.id = p_publication_id)
  ),
  ev as (
    select
      mp.id as publication_id,
      count(*) filter (where e.event_type = 'view')::int as views,
      count(distinct e.actor_key) filter (where e.event_type in ('listen_start', 'listen_complete'))::int as unique_listeners,
      count(distinct e.actor_key) filter (where e.event_type = 'listen_complete')::int as completions,
      count(*) filter (where e.event_type = 'quiz_attempt')::int as quiz_attempts,
      count(distinct e.actor_key) filter (where e.event_type = 'quiz_attempt')::int as quiz_respondents,
      avg(e.score_pct) filter (where e.event_type = 'quiz_attempt') as raw_avg_score,
      count(*) filter (where e.event_type = 'share')::int as shares
    from my_pubs mp
    left join public.publication_events e on e.publication_id = mp.id
    group by mp.id
  ),
  sv as (
    select
      mp.id as publication_id,
      count(s.user_id)::int as saves
    from my_pubs mp
    left join public.publication_saves s on s.publication_id = mp.id
    group by mp.id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'publication_id', mp.id,
        'title', mp.title,
        'slug', mp.slug,
        'content_type', mp.content_type,
        'visibility', mp.visibility,
        'views', ev.views,
        'unique_listeners', ev.unique_listeners,
        'completions', ev.completions,
        'completion_rate', case when ev.unique_listeners >= 5
          then round((ev.completions::numeric / ev.unique_listeners::numeric) * 100, 1)
          else null end,
        'quiz_attempts', ev.quiz_attempts,
        'quiz_respondents', ev.quiz_respondents,
        'average_score', case when ev.quiz_respondents >= 5
          then round(ev.raw_avg_score, 1)
          else null end,
        'saves', sv.saves,
        'shares', ev.shares
      )
      order by mp.created_at desc
    ),
    '[]'::jsonb
  )
  into rows_json
  from my_pubs mp
  join ev on ev.publication_id = mp.id
  join sv on sv.publication_id = mp.id;

  with my_pubs as (
    select p.id from public.publications p where p.owner_id = uid
  ),
  ev_all as (
    select
      count(*) filter (where e.event_type = 'view')::int as views,
      count(distinct e.actor_key) filter (where e.event_type in ('listen_start', 'listen_complete'))::int as unique_listeners,
      count(distinct e.actor_key) filter (where e.event_type = 'listen_complete')::int as completions,
      count(*) filter (where e.event_type = 'quiz_attempt')::int as quiz_attempts,
      count(distinct e.actor_key) filter (where e.event_type = 'quiz_attempt')::int as quiz_respondents,
      avg(e.score_pct) filter (where e.event_type = 'quiz_attempt') as raw_avg_score,
      count(*) filter (where e.event_type = 'share')::int as shares
    from my_pubs mp
    left join public.publication_events e on e.publication_id = mp.id
  ),
  sv_all as (
    select count(*)::int as saves
    from public.publication_saves s
    join my_pubs mp on mp.id = s.publication_id
  )
  select jsonb_build_object(
    'views', ev_all.views,
    'unique_listeners', ev_all.unique_listeners,
    'completions', ev_all.completions,
    'completion_rate', case when ev_all.unique_listeners >= 5
      then round((ev_all.completions::numeric / ev_all.unique_listeners::numeric) * 100, 1)
      else null end,
    'quiz_attempts', ev_all.quiz_attempts,
    'quiz_respondents', ev_all.quiz_respondents,
    'average_score', case when ev_all.quiz_respondents >= 5
      then round(ev_all.raw_avg_score, 1)
      else null end,
    'saves', sv_all.saves,
    'shares', ev_all.shares
  )
  into totals_json
  from ev_all, sv_all;

  return jsonb_build_object('totals', totals_json, 'publications', rows_json);
end;
$$;

revoke all on function public.get_publication_analytics(uuid) from public;
grant execute on function public.get_publication_analytics(uuid) to authenticated;

-- ============================================================================
-- 9. MODERATION: COPYRIGHT COMPLAINTS (ANON + AUTH), APPEALS, QUEUE & ACTIONS
-- ============================================================================
create table if not exists public.copyright_complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  claimant_name text not null check (char_length(trim(claimant_name)) between 2 and 140),
  claimant_email text not null check (char_length(trim(claimant_email)) between 3 and 200),
  organization text not null default '',
  target_url text not null default '',
  publication_id uuid references public.publications(id) on delete set null,
  original_work_description text not null check (char_length(trim(original_work_description)) between 10 and 2000),
  good_faith_confirmed boolean not null default false check (good_faith_confirmed = true),
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  moderator_note text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.copyright_complaints enable row level security;

drop policy if exists "copyright_complaints_insert_any" on public.copyright_complaints;
create policy "copyright_complaints_insert_any"
  on public.copyright_complaints
  for insert
  to anon, authenticated
  with check (
    status = 'open' and reviewed_by is null and reviewed_at is null and moderator_note = ''
    and ((auth.uid() is null and reporter_id is null) or auth.uid() = reporter_id)
  );

drop policy if exists "copyright_complaints_select_own_or_mod" on public.copyright_complaints;
create policy "copyright_complaints_select_own_or_mod"
  on public.copyright_complaints
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_moderator());

-- Allow moderators to view all reports in addition to reporters seeing their own.
drop policy if exists "reports_select_own_or_mod" on public.reports;
drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own_or_mod"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_moderator());

create table if not exists public.moderation_appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('account_suspension', 'publication_removal')),
  target_id text not null,
  reason text not null check (char_length(trim(reason)) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderator_note text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.moderation_appeals enable row level security;

drop policy if exists "appeals_select_own_or_mod" on public.moderation_appeals;
create policy "appeals_select_own_or_mod"
  on public.moderation_appeals
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_moderator());

-- Suspended users must still be able to submit an appeal.
drop policy if exists "appeals_insert_own" on public.moderation_appeals;
create policy "appeals_insert_own"
  on public.moderation_appeals
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create or replace function public.get_moderation_queue()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  reports_json jsonb;
  complaints_json jsonb;
  verifications_json jsonb;
  institutions_json jsonb;
  appeals_json jsonb;
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'reporter_id', r.reporter_id,
        'target_type', r.target_type,
        'target_id', r.target_id,
        'reason', r.reason,
        'details', r.details,
        'status', r.status,
        'created_at', r.created_at
      )
      order by (r.status = 'open') desc, r.created_at desc
    ),
    '[]'::jsonb
  )
  into reports_json
  from public.reports r;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'claimant_name', c.claimant_name,
        'claimant_email', c.claimant_email,
        'organization', c.organization,
        'target_url', c.target_url,
        'publication_id', c.publication_id,
        'original_work_description', c.original_work_description,
        'status', c.status,
        'moderator_note', c.moderator_note,
        'created_at', c.created_at
      )
      order by (c.status = 'open') desc, c.created_at desc
    ),
    '[]'::jsonb
  )
  into complaints_json
  from public.copyright_complaints c;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', v.id,
        'user_id', v.user_id,
        'requested_role', v.requested_role,
        'designation', v.designation,
        'institution', v.institution,
        'department', v.department,
        'evidence_url', v.evidence_url,
        'note', v.note,
        'status', v.status,
        'reviewer_note', v.reviewer_note,
        'created_at', v.created_at,
        'user_name', coalesce(pp.full_name, 'Learner'),
        'user_username', coalesce(pp.username, '')
      )
      order by (v.status = 'pending') desc, v.created_at desc
    ),
    '[]'::jsonb
  )
  into verifications_json
  from public.verification_requests v
  left join public.public_profiles pp on pp.id = v.user_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', i.id,
        'slug', i.slug,
        'name', i.name,
        'location', i.location,
        'website', i.website,
        'verified', i.verified,
        'created_at', i.created_at
      )
      order by i.verified asc, i.created_at desc
    ),
    '[]'::jsonb
  )
  into institutions_json
  from public.institutions i;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'user_id', a.user_id,
        'user_name', coalesce(pp.full_name, 'Learner'),
        'user_username', coalesce(pp.username, ''),
        'target_type', a.target_type,
        'target_id', a.target_id,
        'reason', a.reason,
        'status', a.status,
        'moderator_note', a.moderator_note,
        'created_at', a.created_at
      )
      order by (a.status = 'pending') desc, a.created_at desc
    ),
    '[]'::jsonb
  )
  into appeals_json
  from public.moderation_appeals a
  left join public.public_profiles pp on pp.id = a.user_id;

  return jsonb_build_object(
    'reports', reports_json,
    'complaints', complaints_json,
    'verifications', verifications_json,
    'institutions', institutions_json,
    'appeals', appeals_json
  );
end;
$$;

revoke all on function public.get_moderation_queue() from public;
grant execute on function public.get_moderation_queue() to authenticated;

create or replace function public.moderator_remove_publication(p_publication_id uuid, p_reason text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;

  perform set_config('sutra.allow_privileged_pub_update', 'on', true);
  update public.publications
  set
    removed_at = now(),
    removed_reason = coalesce(nullif(btrim(p_reason), ''), 'Removed by moderator'),
    updated_at = now()
  where id = p_publication_id;
end;
$$;

revoke all on function public.moderator_remove_publication(uuid, text) from public;
grant execute on function public.moderator_remove_publication(uuid, text) to authenticated;

create or replace function public.moderator_restore_publication(p_publication_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;

  perform set_config('sutra.allow_privileged_pub_update', 'on', true);
  update public.publications
  set removed_at = null, removed_reason = null, updated_at = now()
  where id = p_publication_id;
end;
$$;

revoke all on function public.moderator_restore_publication(uuid) from public;
grant execute on function public.moderator_restore_publication(uuid) to authenticated;

create or replace function public.moderator_set_suspension(p_user_id uuid, p_suspended boolean, p_reason text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Cannot change your own suspension status';
  end if;

  perform set_config('sutra.allow_privileged_profile_update', 'on', true);
  update public.profiles
  set
    suspended_at = case when p_suspended then now() else null end,
    suspended_reason = case when p_suspended then coalesce(nullif(btrim(p_reason), ''), 'Suspended by moderator') else null end,
    updated_at = now()
  where id = p_user_id;
end;
$$;

revoke all on function public.moderator_set_suspension(uuid, boolean, text) from public;
grant execute on function public.moderator_set_suspension(uuid, boolean, text) to authenticated;

create or replace function public.moderator_resolve_report(
  p_report_id uuid,
  p_status text,
  p_remove_content boolean default false,
  p_suspend_user boolean default false,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rep record;
  target_owner uuid;
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;
  if p_status not in ('open', 'reviewed', 'resolved') then
    raise exception 'Invalid status';
  end if;

  select * into rep from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'Report not found';
  end if;

  if p_remove_content then
    if rep.target_type = 'publication' and rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      perform public.moderator_remove_publication(rep.target_id::uuid, coalesce(nullif(btrim(p_note), ''), 'Removed following report'));
      select owner_id into target_owner from public.publications where id = rep.target_id::uuid;
    elsif rep.target_type = 'comment' and rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select user_id into target_owner from public.publication_comments where id = rep.target_id::uuid;
      delete from public.publication_comments where id = rep.target_id::uuid;
    end if;
  end if;

  if p_suspend_user then
    if rep.target_type = 'user' and rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      target_owner := rep.target_id::uuid;
    elsif target_owner is null and rep.target_type = 'publication' and rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select owner_id into target_owner from public.publications where id = rep.target_id::uuid;
    elsif target_owner is null and rep.target_type = 'comment' and rep.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select user_id into target_owner from public.publication_comments where id = rep.target_id::uuid;
    end if;

    if target_owner is not null then
      perform public.moderator_set_suspension(target_owner, true, coalesce(nullif(btrim(p_note), ''), 'Suspended following report'));
    end if;
  end if;

  update public.reports set status = p_status where id = p_report_id;
end;
$$;

revoke all on function public.moderator_resolve_report(uuid, text, boolean, boolean, text) from public;
grant execute on function public.moderator_resolve_report(uuid, text, boolean, boolean, text) to authenticated;

create or replace function public.moderator_resolve_complaint(
  p_complaint_id uuid,
  p_status text,
  p_remove_publication boolean default false,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  comp record;
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;
  if p_status not in ('open', 'reviewed', 'resolved', 'dismissed') then
    raise exception 'Invalid status';
  end if;

  select * into comp from public.copyright_complaints where id = p_complaint_id for update;
  if not found then
    raise exception 'Complaint not found';
  end if;

  if p_remove_publication and comp.publication_id is not null then
    perform public.moderator_remove_publication(comp.publication_id, coalesce(nullif(btrim(p_note), ''), 'Removed due to copyright complaint'));
  end if;

  update public.copyright_complaints
  set
    status = p_status,
    moderator_note = coalesce(btrim(p_note), ''),
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    updated_at = now()
  where id = p_complaint_id;
end;
$$;

revoke all on function public.moderator_resolve_complaint(uuid, text, boolean, text) from public;
grant execute on function public.moderator_resolve_complaint(uuid, text, boolean, text) to authenticated;

create or replace function public.moderator_resolve_appeal(
  p_appeal_id uuid,
  p_decision text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  app record;
begin
  if not public.is_moderator() then
    raise exception 'Moderator permission required';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision';
  end if;

  select * into app from public.moderation_appeals where id = p_appeal_id for update;
  if not found then
    raise exception 'Appeal not found';
  end if;

  if p_decision = 'approved' then
    if app.target_type = 'account_suspension' then
      perform public.moderator_set_suspension(app.user_id, false, '');
    elsif app.target_type = 'publication_removal' and app.target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      perform public.moderator_restore_publication(app.target_id::uuid);
    end if;
  end if;

  update public.moderation_appeals
  set
    status = p_decision,
    moderator_note = coalesce(btrim(p_note), ''),
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = p_appeal_id;
end;
$$;

revoke all on function public.moderator_resolve_appeal(uuid, text, text) from public;
grant execute on function public.moderator_resolve_appeal(uuid, text, text) to authenticated;

-- ============================================================================
-- 10. UPDATE GET_PUBLICATION_BY_SLUG AND GET_PUBLIC_PROFILE WITH BATCH 4 FIELDS
-- ============================================================================
create or replace function public.get_publication_by_slug(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  is_mod boolean := public.is_moderator(uid);
  pub record;
  author_rec record;
  likes_cnt integer := 0;
  saves_cnt integer := 0;
  comments_cnt integer := 0;
  viewer_liked boolean := false;
  viewer_saved boolean := false;
  viewer_following boolean := false;
  in_classroom boolean := false;
begin
  select * into pub
  from public.publications
  where slug = p_slug
  limit 1;

  if not found then
    return null;
  end if;

  if uid is not null then
    select exists (
      select 1 from public.classroom_assignments a
      join public.classrooms c on c.id = a.classroom_id
      where a.publication_id = pub.id and c.teacher_id = pub.owner_id and public.is_classroom_member(a.classroom_id, uid)
    ) or exists (
      select 1 from public.classroom_resources r
      join public.classrooms c on c.id = r.classroom_id
      where r.publication_id = pub.id and c.teacher_id = pub.owner_id and public.is_classroom_member(r.classroom_id, uid)
    ) into in_classroom;
  end if;

  if pub.owner_id is distinct from uid and not is_mod then
    if pub.removed_at is not null or public.is_user_suspended(pub.owner_id) then
      return null;
    end if;
    if pub.visibility not in ('public', 'unlisted') and not in_classroom then
      return null;
    end if;
  end if;

  select id, username, full_name, bio, interests, avatar_url,
         role, designation, institution, department, specialisation, verified
  into author_rec
  from public.public_profiles
  where id = pub.owner_id
  limit 1;

  select count(*)::int into likes_cnt
  from public.publication_reactions
  where publication_id = pub.id and kind = 'appreciate';

  select count(*)::int into saves_cnt
  from public.publication_saves
  where publication_id = pub.id;

  select count(*)::int into comments_cnt
  from public.publication_comments
  where publication_id = pub.id;

  if uid is not null then
    select exists(
      select 1 from public.publication_reactions
      where publication_id = pub.id and user_id = uid and kind = 'appreciate'
    ) into viewer_liked;

    select exists(
      select 1 from public.publication_saves
      where publication_id = pub.id and user_id = uid
    ) into viewer_saved;

    select exists(
      select 1 from public.follows
      where follower_id = uid and following_id = pub.owner_id
    ) into viewer_following;
  end if;

  return jsonb_build_object(
    'id', pub.id,
    'owner_id', pub.owner_id,
    'lesson_id', pub.lesson_id,
    'slug', pub.slug,
    'title', pub.title,
    'description', pub.description,
    'source_label', pub.source_label,
    'content_type', pub.content_type,
    'category', pub.category,
    'language', pub.language,
    'duration_seconds', pub.duration_seconds,
    'duration_label', pub.duration_label,
    'cover_variant', pub.cover_variant,
    'cover_accent', pub.cover_accent,
    'cover_image', pub.cover_image,
    'is_ai_generated', pub.is_ai_generated,
    'visibility', pub.visibility,
    'allow_listen', pub.allow_listen,
    'allow_download_original', pub.allow_download_original,
    'allow_comments', pub.allow_comments,
    'allow_save', pub.allow_save,
    'authors', pub.authors,
    'abstract', pub.abstract,
    'publication_year', pub.publication_year,
    'subject', pub.subject,
    'institution_name', pub.institution_name,
    'keywords', pub.keywords,
    'source_url', pub.source_url,
    'access_note', pub.access_note,
    'removed_at', pub.removed_at,
    'removed_reason', pub.removed_reason,
    'snapshot', pub.snapshot,
    'published_audio_paths', case when pub.allow_listen or pub.owner_id = uid then pub.published_audio_paths else '{}'::jsonb end,
    'published_original_path', case when pub.allow_download_original or pub.owner_id = uid then pub.published_original_path else null end,
    'published_original_name', case when pub.allow_download_original or pub.owner_id = uid then pub.published_original_name else null end,
    'created_at', pub.created_at,
    'updated_at', pub.updated_at,
    'likes_count', likes_cnt,
    'saves_count', saves_cnt,
    'comments_count', comments_cnt,
    'viewer_liked', viewer_liked,
    'viewer_saved', viewer_saved,
    'viewer_following', viewer_following,
    'author', jsonb_build_object(
      'id', coalesce(author_rec.id, pub.owner_id),
      'username', coalesce(author_rec.username, ''),
      'full_name', coalesce(author_rec.full_name, 'Sutra.fm Learner'),
      'bio', coalesce(author_rec.bio, ''),
      'interests', coalesce(author_rec.interests, '{}'),
      'avatar_url', author_rec.avatar_url,
      'role', coalesce(author_rec.role, 'learner'),
      'designation', coalesce(author_rec.designation, ''),
      'institution', coalesce(author_rec.institution, ''),
      'department', coalesce(author_rec.department, ''),
      'specialisation', coalesce(author_rec.specialisation, ''),
      'verified', coalesce(author_rec.verified, false)
    )
  );
end;
$$;

create or replace function public.get_public_profile(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  is_mod boolean := public.is_moderator(uid);
  prof record;
  followers_cnt integer := 0;
  following_cnt integer := 0;
  pubs_cnt integer := 0;
  viewer_following boolean := false;
  show_activity boolean := true;
begin
  select id, username, full_name, bio, interests, avatar_url, created_at,
         role, designation, institution, department, specialisation,
         verified, profile_visibility, activity_visibility, is_suspended
  into prof
  from public.public_profiles
  where username = lower(btrim(p_username))
  limit 1;

  if not found then
    return null;
  end if;

  if prof.id is distinct from uid and not is_mod then
    if prof.is_suspended then
      return jsonb_build_object(
        'id', prof.id,
        'username', prof.username,
        'is_suspended', true
      );
    end if;
    if prof.profile_visibility = 'private' then
      return jsonb_build_object(
        'id', prof.id,
        'username', prof.username,
        'profile_visibility', 'private',
        'restricted', true
      );
    end if;
    if prof.profile_visibility = 'members' and uid is null then
      return jsonb_build_object(
        'id', prof.id,
        'username', prof.username,
        'profile_visibility', 'members',
        'restricted', true
      );
    end if;
  end if;

  if uid is not null then
    select exists(
      select 1 from public.follows
      where follower_id = uid and following_id = prof.id
    ) into viewer_following;
  end if;

  show_activity := (
    prof.id = uid
    or is_mod
    or prof.activity_visibility = 'public'
    or (prof.activity_visibility = 'followers' and viewer_following)
  );

  select count(*)::int into followers_cnt
  from public.follows where following_id = prof.id;

  select count(*)::int into following_cnt
  from public.follows where follower_id = prof.id;

  select count(*)::int into pubs_cnt
  from public.publications
  where owner_id = prof.id and visibility = 'public' and removed_at is null;

  return jsonb_build_object(
    'id', prof.id,
    'username', prof.username,
    'full_name', prof.full_name,
    'bio', prof.bio,
    'interests', prof.interests,
    'avatar_url', prof.avatar_url,
    'created_at', prof.created_at,
    'role', prof.role,
    'designation', prof.designation,
    'institution', prof.institution,
    'department', prof.department,
    'specialisation', prof.specialisation,
    'verified', prof.verified,
    'profile_visibility', prof.profile_visibility,
    'activity_visibility', prof.activity_visibility,
    'is_suspended', prof.is_suspended,
    'activity_hidden', not show_activity,
    'followers_count', case when show_activity then followers_cnt else null end,
    'following_count', case when show_activity then following_cnt else null end,
    'publications_count', pubs_cnt,
    'viewer_following', viewer_following
  );
end;
$$;

-- ============================================================================
-- 11. HARDENING
-- ============================================================================
-- Rate limits count created_at, so clients may not choose it.
create or replace function public.force_created_at()
returns trigger
language plpgsql
as $$
begin
  new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  return new;
end;
$$;

drop trigger if exists trg_publications_created_at on public.publications;
create trigger trg_publications_created_at before insert or update on public.publications
  for each row execute function public.force_created_at();
drop trigger if exists trg_comments_created_at on public.publication_comments;
create trigger trg_comments_created_at before insert or update on public.publication_comments
  for each row execute function public.force_created_at();

-- Removed or suspended publications take no new interaction and show no comments.
create or replace function public.publication_allows(p_id uuid, p_action text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.publications p
    where p.id = p_id and (
      p.owner_id = auth.uid()
      or (p.removed_at is null and not public.is_user_suspended(p.owner_id)
          and p.visibility in ('public', 'unlisted') and case p_action
            when 'react' then true
            when 'comment' then p.allow_comments
            when 'save' then p.allow_save
            when 'read' then true
            else false end)
    )
  );
$$;

do $$
begin
  if to_regprocedure('public.publication_comments_unchecked(text)') is null then
    alter function public.get_publication_comments(text) rename to publication_comments_unchecked;
  end if;
end $$;
revoke all on function public.publication_comments_unchecked(text) from public, anon, authenticated;

create or replace function public.get_publication_comments(p_slug text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select case
    when public.publication_allows((select id from public.publications where slug = p_slug), 'read')
      or public.is_moderator()
    then public.publication_comments_unchecked(p_slug)
    else '[]'::jsonb end;
$$;

revoke all on function public.get_publication_comments(text) from public;
grant execute on function public.get_publication_comments(text) to anon, authenticated;

-- Takedowns must reach the files too (the bucket is public by exact URL).
drop policy if exists "published_media_moderator_select" on storage.objects;
create policy "published_media_moderator_select" on storage.objects for select to authenticated
  using (bucket_id = 'published-media' and public.is_moderator());
drop policy if exists "published_media_moderator_delete" on storage.objects;
create policy "published_media_moderator_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'published-media' and public.is_moderator());

drop policy if exists "published_media_insert_own" on storage.objects;
create policy "published_media_insert_own" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_not_suspended()
  );
