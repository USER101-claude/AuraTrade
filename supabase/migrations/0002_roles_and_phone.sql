-- 0002_roles_and_phone.sql
-- Phase 1.5: Phone + notification consent, advisor applications, advisors, audit logs,
-- and transactional review_advisor_application() function.

-- 1. Extend public.profiles with phone, phone_verified, and notification consent flags
alter table public.profiles
  add column if not exists phone text,
  add column if not exists phone_verified boolean not null default false,
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_sms boolean not null default false;

alter table public.profiles
  drop constraint if exists profiles_phone_e164_check;

alter table public.profiles
  add constraint profiles_phone_e164_check
  check (phone is null or phone ~ '^\+[1-9]\d{6,14}$');

-- Safe signup trigger: always force role = 'client', plan = 'free', phone_verified = false.
-- Never throws on malformed boolean metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_phone text;
  valid_phone text;
  safe_notify_email boolean;
  safe_notify_sms boolean;
begin
  raw_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  valid_phone := case
    when raw_phone is not null and raw_phone ~ '^\+[1-9]\d{6,14}$' then raw_phone
    else null
  end;

  safe_notify_email := case
    when lower(coalesce(new.raw_user_meta_data ->> 'notify_email', '')) = 'false' then false
    else true
  end;

  safe_notify_sms := case
    when lower(coalesce(new.raw_user_meta_data ->> 'notify_sms', '')) = 'true' then true
    else false
  end;

  insert into public.profiles (
    id,
    full_name,
    phone,
    phone_verified,
    notify_email,
    notify_sms,
    plan,
    role
  )
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 100),
    valid_phone,
    false,
    safe_notify_email,
    safe_notify_sms,
    'free',
    'client'
  );

  return new;
end;
$$;

-- Extend guard trigger: block authenticated users from changing role, plan, or phone_verified,
-- and reset phone_verified if phone number changes.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'authenticated' then
    if new.role is distinct from old.role
       or new.plan is distinct from old.plan
       or new.phone_verified is distinct from old.phone_verified then
      raise exception 'You are not allowed to modify role, plan, or phone_verified';
    end if;

    if new.phone is distinct from old.phone then
      new.phone_verified := false;
    end if;
  end if;
  return new;
end;
$$;

-- Column-restricted update grant (role, plan, phone_verified stay un-updatable by users)
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, location, bio, phone, notify_email, notify_sms)
  on public.profiles to authenticated;

-- 2. Advisor applications (backend service_role inserts and updates only)
create table if not exists public.advisor_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 120),
  expertise text[] not null default '{}' check (cardinality(expertise) between 1 and 10),
  years_experience int not null check (years_experience >= 0 and years_experience <= 70),
  bio text not null check (char_length(trim(bio)) between 20 and 1000),
  demo_license_no text not null check (char_length(trim(demo_license_no)) between 3 and 80),
  license_label text not null default 'Demo Data' check (license_label = 'Demo Data'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists advisor_applications_one_pending_per_user
  on public.advisor_applications (user_id)
  where status = 'pending';

alter table public.advisor_applications enable row level security;

revoke all on public.advisor_applications from anon, authenticated;
grant select on public.advisor_applications to authenticated;

drop policy if exists "Users can view own advisor applications" on public.advisor_applications;
create policy "Users can view own advisor applications"
  on public.advisor_applications
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 3. Advisors directory profile table (service_role writes only)
create table if not exists public.advisors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles (id) on delete cascade,
  title text not null,
  expertise text[] not null default '{}',
  years_experience int not null default 0,
  bio text not null default '',
  demo_license_no text not null,
  license_label text not null default 'Demo Data' check (license_label = 'Demo Data'),
  verified boolean not null default true,
  availability_status text not null default 'online' check (availability_status in ('online', 'busy', 'away')),
  created_at timestamptz not null default now()
);

alter table public.advisors enable row level security;

revoke all on public.advisors from anon, authenticated;
grant select on public.advisors to anon, authenticated;

drop policy if exists "Anyone can view approved advisors" on public.advisors;
create policy "Anyone can view approved advisors"
  on public.advisors
  for select
  to anon, authenticated
  using (true);

-- 4. Audit logs table (service_role only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from anon, authenticated;

-- 5. Transactional approval/rejection function (service_role only)
create or replace function public.review_advisor_application(
  p_application_id uuid,
  p_admin_id uuid,
  p_decision text
)
returns public.advisor_applications
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app public.advisor_applications;
  v_profile public.profiles;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'INVALID_DECISION: decision must be approved or rejected'
      using errcode = '22023';
  end if;

  select *
  into v_app
  from public.advisor_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'APPLICATION_NOT_FOUND'
      using errcode = 'P0002';
  end if;

  select *
  into v_profile
  from public.profiles
  where id = v_app.user_id
  for update;

  if not found then
    raise exception 'APPLICANT_NOT_FOUND'
      using errcode = 'P0002';
  end if;

  if v_app.status <> 'pending' or v_profile.role <> 'client' then
    raise exception 'APPLICATION_CONFLICT: application must be pending and applicant must be a client'
      using errcode = 'P0001';
  end if;

  update public.advisor_applications
  set
    status = p_decision,
    reviewed_by = p_admin_id,
    reviewed_at = now()
  where id = p_application_id
  returning * into v_app;

  if p_decision = 'approved' then
    update public.profiles
    set role = 'advisor'
    where id = v_app.user_id;

    insert into public.advisors (
      user_id,
      title,
      expertise,
      years_experience,
      bio,
      demo_license_no,
      license_label,
      verified
    )
    values (
      v_app.user_id,
      v_app.title,
      v_app.expertise,
      v_app.years_experience,
      v_app.bio,
      v_app.demo_license_no,
      'Demo Data',
      true
    )
    on conflict (user_id) do update
    set
      title = excluded.title,
      expertise = excluded.expertise,
      years_experience = excluded.years_experience,
      bio = excluded.bio,
      demo_license_no = excluded.demo_license_no,
      license_label = 'Demo Data',
      verified = true;
  end if;

  insert into public.audit_logs (
    actor_id,
    action,
    target_type,
    target_id,
    metadata
  )
  values (
    p_admin_id,
    'advisor_application.' || p_decision,
    'advisor_application',
    v_app.id,
    jsonb_build_object(
      'applicant_id', v_app.user_id,
      'decision', p_decision
    )
  );

  return v_app;
end;
$$;

revoke all on function public.review_advisor_application(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.review_advisor_application(uuid, uuid, text) to service_role;
