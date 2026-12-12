-- Expand admin-managed email templates (forgot password, onboarding, newsletter).

begin;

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
    'marketing.newsletter'
  ));

insert into public.email_template_settings (key, enabled)
values
  ('auth.password_reset', true),
  ('auth.onboarding', false),
  ('marketing.newsletter', true)
on conflict (key) do nothing;

commit;
