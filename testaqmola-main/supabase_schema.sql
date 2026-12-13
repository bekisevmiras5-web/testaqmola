-- Run this file in Supabase Dashboard -> SQL Editor.
-- Do not paste supabase.js here: that file contains JavaScript, not SQL.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  bio text not null default '',
  avatar_url text,
  interests text not null default '',
  skills text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "avatars_read" on storage.objects;
create policy "avatars_read"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Run this migration in Supabase Dashboard -> SQL Editor to enable event signup.
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_slug text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint event_registrations_event_user_unique unique (event_slug, user_id)
);

alter table public.event_registrations enable row level security;
grant select, insert, delete on public.event_registrations to authenticated;

drop policy if exists "event_registrations_select_own" on public.event_registrations;
create policy "event_registrations_select_own"
  on public.event_registrations for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "event_registrations_insert_own" on public.event_registrations;
create policy "event_registrations_insert_own"
  on public.event_registrations for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "event_registrations_delete_own" on public.event_registrations;
create policy "event_registrations_delete_own"
  on public.event_registrations for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.get_event_participant_count(p_event_slug text)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from public.event_registrations where event_slug = p_event_slug;
$$;

revoke all on function public.get_event_participant_count(text) from public;
grant execute on function public.get_event_participant_count(text) to anon, authenticated;

-- Run this migration in Supabase Dashboard -> SQL Editor.
create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  short_description text not null,
  details text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  region text not null,
  format text not null check (format in ('online', 'offline', 'hybrid')),
  venue text not null,
  address text not null,
  organizer_id uuid not null references auth.users(id) on delete cascade,
  organizer_name text not null,
  prize_fund text not null default 'Не указан',
  capacity text not null default 'Не указана',
  image_url text not null,
  image_path text not null,
  program jsonb not null default '[]'::jsonb,
  for_whom text not null default '',
  created_at timestamptz not null default now(),
  constraint community_events_valid_dates check (ends_at > starts_at)
);

alter table public.community_events enable row level security;
grant select on public.community_events to anon, authenticated;
grant insert, update, delete on public.community_events to authenticated;
create index if not exists community_events_starts_at_idx on public.community_events (starts_at desc);
create index if not exists community_events_organizer_id_idx on public.community_events (organizer_id);
create index if not exists event_registrations_user_id_idx on public.event_registrations (user_id);

drop policy if exists "community_events_public_read" on public.community_events;
create policy "community_events_public_read"
  on public.community_events for select to anon, authenticated
  using (true);

drop policy if exists "community_events_owner_insert" on public.community_events;
create policy "community_events_owner_insert"
  on public.community_events for insert to authenticated
  with check (auth.uid() = organizer_id);

drop policy if exists "community_events_owner_update" on public.community_events;
create policy "community_events_owner_update"
  on public.community_events for update to authenticated
  using (auth.uid() = organizer_id)
  with check (auth.uid() = organizer_id);

drop policy if exists "community_events_owner_delete" on public.community_events;
create policy "community_events_owner_delete"
  on public.community_events for delete to authenticated
  using (auth.uid() = organizer_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-covers', 'event-covers', true, 10485760, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "event_covers_insert_own" on storage.objects;
create policy "event_covers_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "event_covers_update_own" on storage.objects;
create policy "event_covers_update_own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "event_covers_delete_own" on storage.objects;
create policy "event_covers_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'event-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
