-- Sutra.fm initial schema, RLS policies, storage bucket, profile trigger, and account deletion.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  preferred_language text not null default 'English',
  avatar_url text,
  daily_goal_minutes integer not null default 30,
  xp integer not null default 0,
  languages_explored text[] not null default '{}',
  unlocked_achievements text[] not null default '{}',
  saved_takeaway_ids text[] not null default '{}',
  rewarded_takeaway_ids text[] not null default '{}',
  bookmarked_experience_ids text[] not null default '{}',
  sample_records jsonb not null default '{}'::jsonb,
  daily_stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled lesson',
  language text not null default 'English',
  category text not null default 'General Knowledge',
  style text not null default 'Concise Briefing',
  source_label text not null default '',
  source_file_path text,
  source_text text,
  audio_paths jsonb not null default '{}'::jsonb,
  job_status text not null default 'ready'
    check (job_status in ('queued', 'reading', 'generating', 'synthesizing', 'ready', 'failed')),
  job_error text,
  content jsonb not null default '{}'::jsonb,
  progress integer not null default 0,
  completed boolean not null default false,
  listened_xp_awarded boolean not null default false,
  quiz_completed boolean not null default false,
  quiz_score integer not null default 0,
  quiz_xp_awarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.notes (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  body text not null,
  timestamp_seconds integer,
  created_at_label text not null default '',
  updated_at_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.flashcard_reviews (
  card_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text,
  box integer not null default 1 check (box between 1 and 5),
  due_at bigint not null,
  last_reviewed_at bigint not null,
  review_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create table if not exists public.activity (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  xp integer not null default 0,
  timestamp_label text not null default '',
  activity_date date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  score integer not null,
  total integer not null default 3,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.usage_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  generations_count integer not null default 0,
  transcriptions_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

-- Enable Row Level Security on every table (owner-only).
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.notes enable row level security;
alter table public.flashcard_reviews enable row level security;
alter table public.activity enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.usage_records enable row level security;

create policy "profiles_owner_all"
  on public.profiles
  for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "lessons_owner_all"
  on public.lessons
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "notes_owner_all"
  on public.notes
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "flashcard_reviews_owner_all"
  on public.flashcard_reviews
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "activity_owner_all"
  on public.activity
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "quiz_attempts_owner_all"
  on public.quiz_attempts
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users may read their usage but not edit it, so a daily limit cannot be reset.
create policy "usage_records_owner_read"
  on public.usage_records
  for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.record_usage(kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or kind not in ('generation', 'transcription') then
    raise exception 'Not allowed';
  end if;
  insert into public.usage_records as u (user_id, usage_date, generations_count, transcriptions_count)
  values (
    auth.uid(),
    (now() at time zone 'utc')::date,
    (kind = 'generation')::int,
    (kind = 'transcription')::int
  )
  on conflict (user_id, usage_date) do update set
    generations_count = u.generations_count + excluded.generations_count,
    transcriptions_count = u.transcriptions_count + excluded.transcriptions_count,
    updated_at = now();
end;
$$;

revoke all on function public.record_usage(text) from public;
grant execute on function public.record_usage(text) to authenticated;

-- Automatically create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Private storage bucket for per-user audio and original uploads.
insert into storage.buckets (id, name, public)
values ('user-files', 'user-files', false)
on conflict (id) do nothing;

create policy "user_files_select_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_files_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_files_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_files_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Security definer account deletion (cleans storage files and deletes auth user, cascading all tables).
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
    where bucket_id = 'user-files'
      and (storage.foldername(name))[1] = uid::text;
  exception when others then
    null;
  end;

  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
