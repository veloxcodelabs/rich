-- Apply in the Supabase SQL editor for project pqbinimfufdyaahmobho, or with supabase db push.
-- Aura Privé member dossiers.
-- One row per auth user. Signup metadata is copied here by a private trigger
-- because email confirmation often means there is no session yet for a client insert.
-- Authorization uses auth.uid() only. user_metadata is never used in policies.

create schema if not exists private;

revoke all on schema private from public;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  cohort text not null default 'female',
  age integer,
  residence text,
  asset_tier text,
  profession text,
  enterprise text,
  education text,
  headline text,
  bio text,
  ideal_date text,
  portrait_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_cohort_check check (cohort in ('male', 'female')),
  constraint profiles_age_check check (age is null or (age >= 18 and age <= 80))
);

comment on table public.profiles is
  'Member dossier for an Aura Privé account. Readable and updatable only by that user.';

revoke all on table public.profiles from public, anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

alter table public.profiles enable row level security;

create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.set_updated_at() to authenticated;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

-- Runs as the function owner when GoTrue inserts auth.users, before a JWT exists.
-- Direct calls are revoked. The new user's id comes from the auth row, not from a claim.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  cohort_value text := coalesce(meta->>'cohort', 'female');
  age_value integer;
begin
  if cohort_value not in ('male', 'female') then
    cohort_value := 'female';
  end if;

  begin
    age_value := nullif(meta->>'age', '')::integer;
  exception
    when others then
      age_value := null;
  end;

  if age_value is not null and (age_value < 18 or age_value > 80) then
    age_value := null;
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    cohort,
    age,
    residence,
    asset_tier,
    profession,
    enterprise,
    education,
    headline,
    bio,
    ideal_date,
    portrait_url
  ) values (
    new.id,
    new.email,
    coalesce(nullif(meta->>'full_name', ''), ''),
    cohort_value,
    age_value,
    nullif(meta->>'residence', ''),
    nullif(meta->>'asset_tier', ''),
    nullif(meta->>'profession', ''),
    nullif(meta->>'enterprise', ''),
    nullif(meta->>'education', ''),
    nullif(meta->>'headline', ''),
    nullif(meta->>'bio', ''),
    nullif(meta->>'ideal_date', ''),
    nullif(meta->>'portrait_url', '')
  );

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated, service_role;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.handle_new_user() to supabase_auth_admin;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
