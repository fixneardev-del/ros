-- Let the admin manage the job and offer emails that Resend already sends.
--
-- The templates themselves keep their built-in copy; a row here only holds an
-- optional override. The enabled flag lets an admin turn a non-essential
-- message off without changing any code, and the sender column reuses the
-- approved identities from lib/emails/senders.ts.

begin;

-- This migration extends the table created by 0010. Fail with a clear message
-- instead of a raw "relation does not exist" if it is run out of order.
do $$
begin
  if to_regclass('public.email_template_settings') is null then
    raise exception 'public.email_template_settings does not exist. Apply 0010_email_management.sql and 0011_email_template_settings_expand.sql before 0012_marketplace_email_templates.sql.';
  end if;
end $$;

do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'email_template_settings'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%key%'
  loop
    execute format('alter table public.email_template_settings drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.email_template_settings
  add constraint email_template_settings_key_check
  check (key in (
    'auth.welcome',
    'auth.signed_in',
    'auth.password_reset',
    'auth.onboarding',
    'job.created.customer',
    'job.created.admin',
    'job.cancelled',
    'job.completed',
    'job.removed',
    'offer.created',
    'offer.accepted',
    'offer.declined',
    'marketing.newsletter'
  ));

insert into public.email_template_settings (key, enabled)
values
  ('job.created.customer', true),
  ('job.created.admin', true),
  ('job.cancelled', true),
  ('job.completed', true),
  ('job.removed', true),
  ('offer.created', true),
  ('offer.accepted', true),
  ('offer.declined', true)
on conflict (key) do nothing;

commit;
