-- Profiles: the display name other players see.
--
-- Run once in the Supabase dashboard SQL editor (Database → SQL Editor → New
-- query → paste → Run). There is no Supabase CLI in this project; this file is
-- the schema's source of truth and is referenced from the README.

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  -- Unique: two accounts can share an email local part across domains
  -- (john.doe@gmail.com, john.doe@yahoo.com) and this is the name players
  -- identify each other by, largely by ear. Identical names are not acceptable.
  username   text not null unique,
  created_at timestamptz not null default now(),
  -- Matches the 1..24 ceiling enforced by server/validators.ts validateName().
  constraint profiles_username_length check (char_length(username) between 1 and 24)
);

alter table public.profiles enable row level security;

-- Your own row only. Other players' usernames never come from here: they arrive
-- in the room snapshot, emitted by the trusted socket server.
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Deliberately no insert or delete policy: rows are created by the trigger
-- below and removed by the cascade. Nothing client-side writes this table.

-- Mirrors usernameFromEmail() in lib/username.ts. Change both together.
create or replace function public.username_from_email(email text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  base text;
begin
  base := lower(split_part(coalesce(email, ''), '@', 1));
  base := regexp_replace(base, '[^a-z0-9._-]', '', 'g');
  base := regexp_replace(base, '^[._-]+|[._-]+$', '', 'g');
  if base = '' then
    return 'player';
  end if;
  return left(base, 24);
end;
$$;

-- Derives the username from the email on the server. raw_user_meta_data is
-- deliberately ignored: it is user-editable through auth.updateUser(), so it can
-- never be trusted for anything a second player will see.
--
-- security definer is required (an auth.users trigger has to write into public);
-- search_path = '' plus fully-qualified names closes the injection path.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base      text;
  candidate text;
  suffix    int := 1;
begin
  base := public.username_from_email(new.email);
  candidate := base;

  while exists (select 1 from public.profiles p where p.username = candidate) loop
    suffix := suffix + 1;
    -- Keep the result inside the 24-character ceiling once suffixed.
    candidate := left(base, 24 - length(suffix::text)) || suffix::text;
  end loop;

  insert into public.profiles (id, username) values (new.id, candidate);
  return new;
end;
$$;

-- Fires at signup, before the email is confirmed, so the profile always exists
-- by the time a first sign-in succeeds.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
