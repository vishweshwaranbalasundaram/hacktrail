-- HackTrail accounts + reminders schema.
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run again: it only creates what's missing.

create extension if not exists pgcrypto;

-- One row per signed-in user. Emails only go out when the user turns a
-- toggle on (both default to off), and every email carries an unsubscribe link.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  reminders_enabled boolean not null default false,
  digest_enabled boolean not null default false,
  digest_state text not null default 'All States',
  digest_category text not null default 'All Categories',
  digest_level text not null default 'All Levels',
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check (char_length(event_id) between 1 and 200),
  event jsonb not null check (pg_column_size(event) < 8000),
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- Written only by the reminder job (service role); stops duplicate emails.
create table if not exists public.reminders_sent (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, event_id, kind)
);

-- Profile details (added for the profile settings page).
alter table public.profiles add column if not exists full_name text check (char_length(full_name) <= 80);
alter table public.profiles add column if not exists college text check (char_length(college) <= 120);
alter table public.profiles add column if not exists city text check (char_length(city) <= 60);
alter table public.profiles add column if not exists home_state text check (char_length(home_state) <= 40);
alter table public.profiles add column if not exists grad_year int check (grad_year between 2020 and 2040);
alter table public.profiles add column if not exists preferred_mode text check (preferred_mode in ('Online','Offline'));
alter table public.profiles add column if not exists interests text[] not null default '{}' check (cardinality(interests) <= 10);
alter table public.profiles add column if not exists website text check (website ~ '^https://' and char_length(website) <= 200);

alter table public.profiles enable row level security;
alter table public.saved_events enable row level security;
alter table public.reminders_sent enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Users may change only their own email settings, never email/token/id.
revoke update on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (reminders_enabled, digest_enabled, digest_state, digest_category, digest_level, updated_at,
               full_name, college, city, home_state, grad_year, preferred_mode, interests, website)
  on public.profiles to authenticated;

drop policy if exists "own saved events" on public.saved_events;
create policy "own saved events" on public.saved_events
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.saved_events to authenticated;
revoke all on public.reminders_sent from anon, authenticated;

-- Create the profile row when someone signs in for the first time.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 80))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Unsubscribe from the link in an email, without signing in.
create or replace function public.unsubscribe(token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.profiles
     set reminders_enabled = false, digest_enabled = false, updated_at = now()
   where unsubscribe_token = token;
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.unsubscribe(uuid) from public;
grant execute on function public.unsubscribe(uuid) to anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- "Delete my account" on the profile page. Removes the sign-in and, through
-- the foreign keys above, the profile, saved events and email history.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
