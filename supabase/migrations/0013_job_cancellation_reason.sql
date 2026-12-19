-- Bare-minimum pilot: record why a customer closed a job.

alter table public.job_requests
  add column if not exists cancellation_reason text;
