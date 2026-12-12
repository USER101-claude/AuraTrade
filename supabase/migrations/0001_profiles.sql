-- 0001_profiles.sql
-- Phase 1: User profiles, safe signup trigger, and column-restricted RLS

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  avatar_url text,
  location text not null default '' check (char_length(location) <= 100),
  bio text not null default '' check (char_length(bio) <= 500),
  plan text not null default 'free' check (plan in ('free', 'premium')),
  role text not null default 'client' check (role in ('client', 'advisor', 'admin')),
  created_at timestamptz not null default now()
);

-- Always create profile on auth.users insert; force role = 'client' and plan = 'free'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, plan, role)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 100),
    'free',
    'client'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Guard trigger: block authenticated users from modifying role or plan
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    if new.role is distinct from old.role or new.plan is distinct from old.plan then
      raise exception 'You are not allowed to modify role or plan';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role_plan on public.profiles;
create trigger guard_profile_role_plan
  before update on public.profiles
  for each row
  execute function public.prevent_profile_privilege_escalation();

-- Enable RLS
alter table public.profiles enable row level security;

-- Revoke broad privileges and grant only safe operations
revoke all on public.profiles from anon;
revoke insert, delete, update on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, location, bio) on public.profiles to authenticated;

-- Users can read only their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Users can update only their own profile
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
