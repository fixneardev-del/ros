-- Admin-managed email settings, marketing campaigns, and inbox metadata.
--
-- This keeps the existing transactional outbox/delivery tracking (0009) and
-- adds a small settings layer so an admin can customise the signup and
-- sign-in emails and send marketing email from the app.

begin;

-- Editable settings for the built-in auth emails. The code falls back to the
-- built-in copy when a row is missing or a field is blank.
create table if not exists public.email_template_settings (
  key text primary key check (key in ('auth.welcome', 'auth.signed_in')),
  enabled boolean not null default true,
  sender_email text not null default '',
  subject text not null default '',
  heading text not null default '',
  body text not null default '',
  cta_label text not null default '',
  cta_url text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.email_template_settings enable row level security;

drop policy if exists "email_template_settings_select_admin" on public.email_template_settings;
create policy "email_template_settings_select_admin"
on public.email_template_settings for select
using (public.is_admin());

drop policy if exists "email_template_settings_insert_admin" on public.email_template_settings;
create policy "email_template_settings_insert_admin"
on public.email_template_settings for insert
with check (public.is_admin());

drop policy if exists "email_template_settings_update_admin" on public.email_template_settings;
create policy "email_template_settings_update_admin"
on public.email_template_settings for update
using (public.is_admin())
with check (public.is_admin());

grant all on table public.email_template_settings to anon, authenticated, service_role;

insert into public.email_template_settings (key)
values ('auth.welcome'), ('auth.signed_in')
on conflict (key) do nothing;

-- Marketing opt-in. Default false so marketing email is only sent to people
-- who have explicitly opted in, unless an admin deliberately chooses a wider
-- audience for a service announcement.
alter table public.notification_preferences
  add column if not exists marketing_opt_in boolean not null default false;

-- Marketing campaigns sent by an admin. Individual deliveries are recorded in
-- notification_deliveries (template = 'marketing.campaign').
create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  sender_name text not null default '',
  sender_email text not null default '',
  subject text not null,
  heading text not null,
  body text not null,
  cta_label text not null default '',
  cta_url text not null default '',
  audience text not null default 'marketing_opt_in'
    check (audience in ('marketing_opt_in', 'all_customers', 'all_users')),
  status text not null default 'draft'
    check (status in ('draft', 'sending', 'sent', 'partially_sent', 'failed')),
  recipient_count int not null default 0,
  delivered_count int not null default 0,
  failed_count int not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists email_campaigns_created_idx
  on public.email_campaigns(created_at desc);

alter table public.email_campaigns enable row level security;

drop policy if exists "email_campaigns_select_admin" on public.email_campaigns;
create policy "email_campaigns_select_admin"
on public.email_campaigns for select
using (public.is_admin());

drop policy if exists "email_campaigns_insert_admin" on public.email_campaigns;
create policy "email_campaigns_insert_admin"
on public.email_campaigns for insert
with check (public.is_admin());

drop policy if exists "email_campaigns_update_admin" on public.email_campaigns;
create policy "email_campaigns_update_admin"
on public.email_campaigns for update
using (public.is_admin())
with check (public.is_admin());

grant all on table public.email_campaigns to anon, authenticated, service_role;

-- Extra inbox metadata so received (inbound) emails can be shown clearly.
alter table public.contact_messages
  add column if not exists to_email text,
  add column if not exists from_name text;

commit;
