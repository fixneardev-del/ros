-- Moderation and audit rows name the person who acted. If that person is
-- deleted, keep the record and clear the link instead of blocking the delete
-- with a foreign key error.
alter table public.audit_log
  drop constraint if exists audit_log_actor_id_fkey;
alter table public.audit_log
  add constraint audit_log_actor_id_fkey
  foreign key (actor_id) references public.profiles(id) on delete set null;

alter table public.profiles
  drop constraint if exists profiles_suspended_by_fkey;
alter table public.profiles
  add constraint profiles_suspended_by_fkey
  foreign key (suspended_by) references public.profiles(id) on delete set null;

alter table public.provider_profiles
  drop constraint if exists provider_profiles_reviewed_by_fkey;
alter table public.provider_profiles
  add constraint provider_profiles_reviewed_by_fkey
  foreign key (reviewed_by) references public.profiles(id) on delete set null;

alter table public.provider_profiles
  drop constraint if exists provider_profiles_suspended_by_fkey;
alter table public.provider_profiles
  add constraint provider_profiles_suspended_by_fkey
  foreign key (suspended_by) references public.profiles(id) on delete set null;

alter table public.job_requests
  drop constraint if exists job_requests_removed_by_fkey;
alter table public.job_requests
  add constraint job_requests_removed_by_fkey
  foreign key (removed_by) references public.profiles(id) on delete set null;

alter table public.provider_offers
  drop constraint if exists provider_offers_removed_by_fkey;
alter table public.provider_offers
  add constraint provider_offers_removed_by_fkey
  foreign key (removed_by) references public.profiles(id) on delete set null;

alter table public.reports
  drop constraint if exists reports_reporter_id_fkey;
alter table public.reports
  add constraint reports_reporter_id_fkey
  foreign key (reporter_id) references public.profiles(id) on delete set null;

notify pgrst, 'reload schema';
