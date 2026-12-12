-- Delivery state for transactional email.
--
-- The outbox already records the lifecycle of a row: queued, sent, failed or
-- skipped. That column answers "did the application hand the message to
-- Resend". It cannot answer "did the message arrive", which is a different
-- question and a different vocabulary, so the provider verdict lives in its
-- own column.
--
-- `delivery_status` is the verdict from the receiving mail server:
-- delivered, delayed, bounced, complained, suppressed or failed. It is null
-- until a webhook says otherwise, which is the correct answer for a message
-- sent before the webhook was configured.

alter table public.notification_deliveries
  add column if not exists delivery_status text null;

alter table public.notification_deliveries
  add column if not exists delivered_at timestamptz null;

alter table public.notification_deliveries
  add column if not exists bounced_at timestamptz null;

alter table public.notification_deliveries
  add column if not exists complained_at timestamptz null;

alter table public.notification_deliveries
  add column if not exists opened_at timestamptz null;

alter table public.notification_deliveries
  add column if not exists clicked_at timestamptz null;

alter table public.notification_deliveries
  add column if not exists last_event_at timestamptz null;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.notification_deliveries'::regclass
      and conname = 'notification_deliveries_delivery_status_check'
  ) then
    alter table public.notification_deliveries
      drop constraint notification_deliveries_delivery_status_check;
  end if;

  alter table public.notification_deliveries
    add constraint notification_deliveries_delivery_status_check
    check (
      delivery_status is null or delivery_status in (
        'delivered',
        'delayed',
        'bounced',
        'complained',
        'suppressed',
        'failed'
      )
    );
end $$;

-- The webhook finds the row by the provider message id, so that lookup needs
-- an index. The rows are few relative to the table, so a plain index is
-- enough.
create index if not exists idx_notification_deliveries_provider_message
  on public.notification_deliveries(provider_message_id)
  where provider_message_id is not null;

-- An administrator can now see what happened to the messages that were sent.
create index if not exists idx_notification_deliveries_delivery_status
  on public.notification_deliveries(delivery_status)
  where delivery_status is not null;

-- A support message can now arrive by email as well as through the contact
-- form, so the origin is recorded. The form stays 'form'.
alter table public.contact_messages
  add column if not exists source text not null default 'form';

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.contact_messages'::regclass
      and conname = 'contact_messages_source_check'
  ) then
    alter table public.contact_messages
      drop constraint contact_messages_source_check;
  end if;

  alter table public.contact_messages
    add constraint contact_messages_source_check
    check (source in ('form', 'email'));
end $$;

-- The support inbox lists the newest messages first, and the origin is now
-- part of what an administrator reads.
create index if not exists contact_messages_source_created_idx
  on public.contact_messages(source, created_at desc);

-- Only the form can be used by the public. A visitor cannot claim that a
-- message arrived by email, because only the webhook — which runs with the
-- service role — may write a message with that origin.
drop policy if exists "contact_messages_insert_public" on public.contact_messages;
create policy "contact_messages_insert_public"
on public.contact_messages for insert
with check (status = 'new' and source = 'form');
