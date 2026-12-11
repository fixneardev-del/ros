-- Pilot support: test-record marking, report triage fields and waitlist
-- service capture.
--
-- These are the fields the admin dashboard needs in order to answer the
-- questions asked during the pilot review.

-- Test records are marked on the profile, so every record that belongs to
-- that person is excluded from the live figures in one place.
alter table public.profiles
  add column if not exists is_test boolean not null default false;

create index if not exists profiles_is_test_idx on public.profiles(is_test);

-- Only an administrator may mark a profile as a test record. Without this a
-- member could flag their own profile and take their jobs out of the pilot
-- figures.
create or replace function public.enforce_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
    or new.is_suspended is distinct from old.is_suspended
    or new.is_test is distinct from old.is_test then
    raise exception 'Only an administrator can change roles or suspension. The test flag is administrator only too.';
  end if;

  -- The name comes from the sign-in provider, so it is not the member's to
  -- change. This rule was added in migration 0002 and is kept here.
  if new.full_name is distinct from old.full_name then
    raise exception 'Name is set by your sign-in provider. Ask an administrator to change it.';
  end if;

  return new;
end;
$$;

-- A report can be triaged: what it is about, how urgent it is and who is
-- picking it up.
alter table public.reports
  add column if not exists priority text not null default 'normal';
alter table public.reports
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null;

alter table public.reports
  drop constraint if exists reports_priority_check;
alter table public.reports
  add constraint reports_priority_check
  check (priority in ('low', 'normal', 'high'));

create index if not exists reports_status_created_idx on public.reports(status, created_at desc);

-- The waitlist asks which service someone wanted, so demand can be broken
-- down by service as well as by area.
alter table public.interest_signups
  add column if not exists service text;
alter table public.interest_signups
  add column if not exists district text;

create index if not exists interest_signups_district_idx on public.interest_signups(district);

-- The audit log keeps the previous and the new value for a settings change,
-- so an admin can see exactly what moved.
alter table public.audit_log
  add column if not exists previous_value text;
alter table public.audit_log
  add column if not exists new_value text;

-- A download of an export is itself an action worth recording.
create table if not exists public.export_downloads (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  export_type text not null,
  row_count integer,
  created_at timestamptz not null default now()
);

alter table public.export_downloads enable row level security;

drop policy if exists "export_downloads_select_admin" on public.export_downloads;
create policy "export_downloads_select_admin"
on public.export_downloads for select
using (public.is_admin());

drop policy if exists "export_downloads_insert_admin" on public.export_downloads;
create policy "export_downloads_insert_admin"
on public.export_downloads for insert
with check (public.is_admin());

grant all on table public.export_downloads to anon, authenticated, service_role;

-- The support inbox. A message sent through the public contact form is
-- stored here as well as emailed, so an admin can read and answer it from
-- the dashboard even if email delivery is failing.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  reply text null,
  replied_at timestamptz null,
  replied_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_status_created_idx
  on public.contact_messages(status, created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "contact_messages_select_admin" on public.contact_messages;
create policy "contact_messages_select_admin"
on public.contact_messages for select
using (public.is_admin());

-- Anyone can send a message through the public contact form. The rows are
-- readable by an admin only.
drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public"
on public.contact_messages for insert
with check (status = 'new');

drop policy if exists "contact_messages_update_admin" on public.contact_messages;
create policy "contact_messages_update_admin"
on public.contact_messages for update
using (public.is_admin())
with check (public.is_admin());

grant all on table public.contact_messages to anon, authenticated, service_role;
