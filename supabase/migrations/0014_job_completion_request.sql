-- Bare-minimum handover alignment: provider marks work finished, customer confirms.

alter table public.job_requests
  add column if not exists completion_requested_at timestamptz,
  add column if not exists completion_requested_by uuid references public.profiles(id);
