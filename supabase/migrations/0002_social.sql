-- Sutra.fm Batch 3: Public profiles, publications, follows, reactions, comments, saves, collections, and reports.
-- Enforces strict RLS: unlisted publications are only fetched by slug via security definer RPC,
-- owner lessons/user-files remain private, and email addresses are never exposed publicly.

-- 1. Extend private profiles with public-facing fields (email stays private on profiles).
alter table public.profiles
  add column if not exists username text,
  add column if not exists bio text not null default '',
  add column if not exists interests text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_username_format'
  ) then
    alter table public.profiles
      add constraint profiles_username_format
      check (username is null or username ~ '^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$');
  end if;
end $$;

create unique index if not exists profiles_username_unique_idx
  on public.profiles (username)
  where username is not null;

-- Safe public projection table (never contains email, daily_stats, or private records).
create table if not exists public.public_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  username text unique not null,
  full_name text not null default '',
  bio text not null default '',
  interests text[] not null default '{}',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

drop policy if exists "public_profiles_read_all" on public.public_profiles;
create policy "public_profiles_read_all"
  on public.public_profiles
  for select
  to anon, authenticated
  using (true);

create or replace function public.generate_unique_username(base_name text, uid uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text;
  candidate text;
  suffix_num integer := 0;
  fallback text := 'learner-' || substr(replace(uid::text, '-', ''), 1, 6);
begin
  cleaned := lower(coalesce(base_name, ''));
  cleaned := regexp_replace(cleaned, '[^a-z0-9_-]+', '-', 'g');
  cleaned := regexp_replace(cleaned, '-{2,}', '-', 'g');
  cleaned := btrim(cleaned, '-_');

  if char_length(cleaned) < 3 then
    cleaned := fallback;
  end if;

  cleaned := left(cleaned, 22);
  cleaned := btrim(cleaned, '-_');
  if char_length(cleaned) < 3 then
    cleaned := fallback;
  end if;

  candidate := cleaned;
  while exists (select 1 from public.profiles p where p.username = candidate and p.id <> uid) loop
    suffix_num := suffix_num + 1;
    if suffix_num > 20 then
      candidate := left(cleaned, 18) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
      exit;
    end if;
    candidate := left(cleaned, 24) || '-' || suffix_num::text;
  end loop;

  return candidate;
end;
$$;

create or replace function public.profiles_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.username is null or btrim(new.username) = '' then
    new.username := public.generate_unique_username(new.full_name, new.id);
  else
    new.username := lower(btrim(new.username));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_write on public.profiles;
create trigger trg_profiles_before_write
  before insert or update on public.profiles
  for each row execute function public.profiles_before_write();

create or replace function public.sync_public_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.public_profiles (
    id, username, full_name, bio, interests, avatar_url, created_at, updated_at
  )
  values (
    new.id,
    new.username,
    coalesce(new.full_name, ''),
    coalesce(new.bio, ''),
    coalesce(new.interests, '{}'),
    new.avatar_url,
    coalesce(new.created_at, now()),
    now()
  )
  on conflict (id) do update set
    username = excluded.username,
    full_name = excluded.full_name,
    bio = excluded.bio,
    interests = excluded.interests,
    avatar_url = excluded.avatar_url,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_sync_public on public.profiles;
create trigger trg_profiles_sync_public
  after insert or update on public.profiles
  for each row execute function public.sync_public_profile();

-- Backfill existing profiles without usernames into public_profiles.
update public.profiles
set username = public.generate_unique_username(full_name, id)
where username is null or btrim(username) = '';

insert into public.public_profiles (id, username, full_name, bio, interests, avatar_url, created_at, updated_at)
select
  id,
  username,
  coalesce(full_name, ''),
  coalesce(bio, ''),
  coalesce(interests, '{}'),
  avatar_url,
  created_at,
  updated_at
from public.profiles
where username is not null
on conflict (id) do update set
  username = excluded.username,
  full_name = excluded.full_name,
  bio = excluded.bio,
  interests = excluded.interests,
  avatar_url = excluded.avatar_url,
  updated_at = now();

-- 2. Publications (immutable/versioned snapshot of a lesson).
create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  slug text unique not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '',
  source_label text not null default '',
  content_type text not null default 'Study Notes',
  category text not null default 'General Knowledge',
  language text not null default 'English',
  duration_seconds integer not null default 120,
  duration_label text not null default '2:00',
  cover_variant text not null default 'notebook',
  cover_accent text not null default '#3478F6',
  cover_image text,
  is_ai_generated boolean not null default true,
  visibility text not null default 'private'
    check (visibility in ('private', 'unlisted', 'public')),
  allow_listen boolean not null default true,
  allow_download_original boolean not null default false,
  allow_comments boolean not null default true,
  allow_save boolean not null default true,
  snapshot jsonb not null default '{}'::jsonb,
  published_audio_paths jsonb not null default '{}'::jsonb,
  published_original_path text,
  published_original_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, lesson_id)
);

create index if not exists publications_public_created_idx
  on public.publications (created_at desc)
  where visibility = 'public';

create index if not exists publications_owner_idx
  on public.publications (owner_id, updated_at desc);

alter table public.publications enable row level security;

-- Unlisted NEVER appears in table listings; only public or owner's own rows are selectable.
drop policy if exists "publications_select_public_or_owner" on public.publications;
create policy "publications_select_public_or_owner"
  on public.publications
  for select
  to anon, authenticated
  using (visibility = 'public' or auth.uid() = owner_id);

drop policy if exists "publications_owner_insert" on public.publications;
create policy "publications_owner_insert"
  on public.publications
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "publications_owner_update" on public.publications;
create policy "publications_owner_update"
  on public.publications
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "publications_owner_delete" on public.publications;
create policy "publications_owner_delete"
  on public.publications
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- Policy subqueries run under the caller's RLS, which hides unlisted rows; check permissions here instead.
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
      or (p.visibility in ('public', 'unlisted') and case p_action
            when 'react' then true
            when 'comment' then p.allow_comments
            when 'save' then p.allow_save
            else false end)
    )
  );
$$;

-- Counts only: who saved a publication stays private.
create or replace function public.get_publication_counts(p_ids uuid[])
returns table (publication_id uuid, likes integer, saves integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.id,
    (select count(*)::int from public.publication_reactions r where r.publication_id = p.id),
    (select count(*)::int from public.publication_saves s where s.publication_id = p.id)
  from public.publications p
  where p.id = any (p_ids) and (p.visibility = 'public' or p.owner_id = auth.uid());
$$;

-- 3. Follows
create table if not exists public.follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists follows_following_idx on public.follows (following_id);

alter table public.follows enable row level security;

drop policy if exists "follows_select_all" on public.follows;
create policy "follows_select_all"
  on public.follows
  for select
  to anon, authenticated
  using (true);

drop policy if exists "follows_insert_own" on public.follows;
create policy "follows_insert_own"
  on public.follows
  for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "follows_delete_own" on public.follows;
create policy "follows_delete_own"
  on public.follows
  for delete
  to authenticated
  using (auth.uid() = follower_id);

-- 4. Reactions (appreciate)
create table if not exists public.publication_reactions (
  publication_id uuid not null references public.publications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'appreciate' check (kind in ('appreciate')),
  created_at timestamptz not null default now(),
  primary key (publication_id, user_id, kind)
);

create index if not exists publication_reactions_pub_idx
  on public.publication_reactions (publication_id);

alter table public.publication_reactions enable row level security;

drop policy if exists "reactions_select_visible" on public.publication_reactions;
create policy "reactions_select_visible"
  on public.publication_reactions
  for select
  to anon, authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.publications p
      where p.id = publication_id
        and (p.visibility = 'public' or p.owner_id = auth.uid())
    )
  );

drop policy if exists "reactions_insert_own" on public.publication_reactions;
create policy "reactions_insert_own"
  on public.publication_reactions
  for insert
  to authenticated
  with check (auth.uid() = user_id and public.publication_allows(publication_id, 'react'));

drop policy if exists "reactions_delete_own" on public.publication_reactions;
create policy "reactions_delete_own"
  on public.publication_reactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Comments with replies
create table if not exists public.publication_comments (
  id uuid primary key default gen_random_uuid(),
  publication_id uuid not null references public.publications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.publication_comments(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publication_comments_pub_idx
  on public.publication_comments (publication_id, created_at asc);

alter table public.publication_comments enable row level security;

drop policy if exists "comments_select_visible" on public.publication_comments;
create policy "comments_select_visible"
  on public.publication_comments
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.publications p
      where p.id = publication_id
        and (p.visibility = 'public' or p.owner_id = auth.uid())
    )
  );

drop policy if exists "comments_insert_allowed" on public.publication_comments;
create policy "comments_insert_allowed"
  on public.publication_comments
  for insert
  to authenticated
  with check (auth.uid() = user_id and public.publication_allows(publication_id, 'comment'));

drop policy if exists "comments_update_own" on public.publication_comments;
create policy "comments_update_own"
  on public.publication_comments
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "comments_delete_own_or_owner" on public.publication_comments;
create policy "comments_delete_own_or_owner"
  on public.publication_comments
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.publications p
      where p.id = publication_id and p.owner_id = auth.uid()
    )
  );

create or replace function public.keep_comment_target()
returns trigger
language plpgsql
as $$
begin
  new.publication_id := old.publication_id;
  new.parent_id := old.parent_id;
  return new;
end;
$$;

drop trigger if exists trg_comments_keep_target on public.publication_comments;
create trigger trg_comments_keep_target
  before update on public.publication_comments
  for each row execute function public.keep_comment_target();

-- 6. Saves
create table if not exists public.publication_saves (
  publication_id uuid not null references public.publications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (publication_id, user_id)
);

create index if not exists publication_saves_user_idx
  on public.publication_saves (user_id, created_at desc);

alter table public.publication_saves enable row level security;

drop policy if exists "saves_select_visible" on public.publication_saves;
create policy "saves_select_visible"
  on public.publication_saves
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "saves_insert_allowed" on public.publication_saves;
create policy "saves_insert_allowed"
  on public.publication_saves
  for insert
  to authenticated
  with check (auth.uid() = user_id and public.publication_allows(publication_id, 'save'));

drop policy if exists "saves_delete_own" on public.publication_saves;
create policy "saves_delete_own"
  on public.publication_saves
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 7. Collections and items
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text unique not null,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '',
  category text not null default 'General Knowledge',
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists collections_owner_idx on public.collections (owner_id, updated_at desc);

create table if not exists public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (collection_id, publication_id)
);

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;

drop policy if exists "collections_select_public_or_owner" on public.collections;
create policy "collections_select_public_or_owner"
  on public.collections
  for select
  to anon, authenticated
  using (is_public = true or auth.uid() = owner_id);

drop policy if exists "collections_owner_insert" on public.collections;
create policy "collections_owner_insert"
  on public.collections
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "collections_owner_update" on public.collections;
create policy "collections_owner_update"
  on public.collections
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "collections_owner_delete" on public.collections;
create policy "collections_owner_delete"
  on public.collections
  for delete
  to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "collection_items_select_visible" on public.collection_items;
create policy "collection_items_select_visible"
  on public.collection_items
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id
        and (c.is_public = true or c.owner_id = auth.uid())
    )
    and exists (
      select 1 from public.publications p
      where p.id = publication_id
        and (p.visibility = 'public' or p.owner_id = auth.uid())
    )
  );

drop policy if exists "collection_items_owner_write" on public.collection_items;
create policy "collection_items_owner_write"
  on public.collection_items
  for all
  to authenticated
  using (
    exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = auth.uid())
  )
  with check (
    exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = auth.uid())
    and public.publication_allows(publication_id, 'save')
  );

-- 8. Reports (publication, comment, or user)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('publication', 'comment', 'user')),
  target_id text not null,
  reason text not null check (reason in ('spam', 'harassment', 'copyright', 'misinformation', 'inappropriate', 'other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

-- 9. Storage bucket for published audio & permitted original downloads (owner's user-files stays private).
-- Public bucket with random file names: a file is reachable only by its exact URL, which is handed out
-- by the publication row / slug function. Nobody but the owner can list. Revoking permission deletes the file.
insert into storage.buckets (id, name, public)
values ('published-media', 'published-media', true)
on conflict (id) do update set public = true;

drop policy if exists "published_media_select" on storage.objects;
create policy "published_media_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "published_media_insert_own" on storage.objects;
create policy "published_media_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "published_media_update_own" on storage.objects;
create policy "published_media_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "published_media_delete_own" on storage.objects;
create policy "published_media_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'published-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 10. Security definer functions for unlisted slug lookup, comments, and public profiles.
create or replace function public.get_publication_by_slug(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pub record;
  author_rec record;
  likes_cnt integer := 0;
  saves_cnt integer := 0;
  comments_cnt integer := 0;
  viewer_liked boolean := false;
  viewer_saved boolean := false;
  viewer_following boolean := false;
begin
  select * into pub
  from public.publications
  where slug = p_slug
    and (visibility in ('public', 'unlisted') or owner_id = uid)
  limit 1;

  if not found then
    return null;
  end if;

  select id, username, full_name, bio, interests, avatar_url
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
      'avatar_url', author_rec.avatar_url
    )
  );
end;
$$;

revoke all on function public.get_publication_by_slug(text) from public;
grant execute on function public.get_publication_by_slug(text) to anon, authenticated;

create or replace function public.get_publication_comments(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pub record;
  result jsonb;
begin
  select id, owner_id, visibility, allow_comments into pub
  from public.publications
  where slug = p_slug
    and (visibility in ('public', 'unlisted') or owner_id = uid)
  limit 1;

  if not found then
    return '[]'::jsonb;
  end if;

  if not pub.allow_comments and pub.owner_id is distinct from uid then
    return '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'publication_id', c.publication_id,
        'user_id', c.user_id,
        'parent_id', c.parent_id,
        'body', c.body,
        'created_at', c.created_at,
        'updated_at', c.updated_at,
        'author', jsonb_build_object(
          'id', c.user_id,
          'username', coalesce(pp.username, ''),
          'full_name', coalesce(pp.full_name, 'Sutra.fm Learner'),
          'avatar_url', pp.avatar_url
        )
      )
      order by c.created_at asc
    ),
    '[]'::jsonb
  )
  into result
  from public.publication_comments c
  left join public.public_profiles pp on pp.id = c.user_id
  where c.publication_id = pub.id;

  return result;
end;
$$;

revoke all on function public.get_publication_comments(text) from public;
grant execute on function public.get_publication_comments(text) to anon, authenticated;

create or replace function public.get_public_profile(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prof record;
  followers_cnt integer := 0;
  following_cnt integer := 0;
  pubs_cnt integer := 0;
  viewer_following boolean := false;
begin
  select id, username, full_name, bio, interests, avatar_url, created_at
  into prof
  from public.public_profiles
  where username = lower(btrim(p_username))
  limit 1;

  if not found then
    return null;
  end if;

  select count(*)::int into followers_cnt
  from public.follows where following_id = prof.id;

  select count(*)::int into following_cnt
  from public.follows where follower_id = prof.id;

  select count(*)::int into pubs_cnt
  from public.publications where owner_id = prof.id and visibility = 'public';

  if uid is not null then
    select exists(
      select 1 from public.follows
      where follower_id = uid and following_id = prof.id
    ) into viewer_following;
  end if;

  return jsonb_build_object(
    'id', prof.id,
    'username', prof.username,
    'full_name', prof.full_name,
    'bio', prof.bio,
    'interests', prof.interests,
    'avatar_url', prof.avatar_url,
    'created_at', prof.created_at,
    'followers_count', followers_cnt,
    'following_count', following_cnt,
    'publications_count', pubs_cnt,
    'viewer_following', viewer_following
  );
end;
$$;

revoke all on function public.get_public_profile(text) from public;
grant execute on function public.get_public_profile(text) to anon, authenticated;

-- Update account deletion to also clean published-media bucket.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth, storage
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  begin
    delete from storage.objects
    where bucket_id in ('user-files', 'published-media')
      and (storage.foldername(name))[1] = uid::text;
  exception when others then
    null;
  end;

  delete from auth.users where id = uid;
end;
$$;
