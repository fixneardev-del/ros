-- Labelled test records for the pilot walkthrough.
--
-- These records exist so the same job and offer can be followed from both
-- sides without guessing which account is which. Every name is prefixed with
-- "WT" (walkthrough) so it is obvious at a glance that a record is test data
-- and never a real customer.
--
-- Run this in the Supabase SQL editor after 0001_init.sql, 0005 and
-- 0006_reviews_and_community.sql. It is safe to run again: every row is
-- either deleted first or written with an upsert.
--
-- Do not run this against production.
--
-- The sign-in details for all three accounts are:
--   customer@wt.ros.test   / password123   Nina Walker (customer)
--   provider@wt.ros.test   / password123   Pat Provider (approved provider)
--   trades@wt.ros.test     / password123   Tia Trades (second approved provider)
--   cleaner@wt.ros.test    / password123   Cal Cleaner (approved provider, G3)
--   pending@wt.ros.test    / password123   Pete Pending (application under review)
--   admin@wt.ros.test      / password123   Ada Admin (admin)

-- ---------------------------------------------------------------------------
-- Sign-in accounts
-- ---------------------------------------------------------------------------

delete from auth.users where email in (
  'customer@wt.ros.test',
  'provider@wt.ros.test',
  'pending@wt.ros.test',
  'admin@wt.ros.test',
  'trades@wt.ros.test',
  'cleaner@wt.ros.test'
);

do $$
declare
  v_hash text;
  v_id uuid;
  v_email text;
  v_name text;
begin
  -- pgcrypto lives in the extensions schema on a hosted project and in
  -- public on a local stack, so the password hash is built with whichever
  -- one is there. The password is hashed the same way GoTrue does it, and
  -- the instance id is the default GoTrue instance.
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where p.proname = 'crypt' and n.nspname = 'extensions'
  ) then
    execute $q$select extensions.crypt('password123', extensions.gen_salt('bf'))$q$
      into v_hash;
  else
    execute $q$select public.crypt('password123', public.gen_salt('bf'))$q$
      into v_hash;
  end if;

  for v_id, v_email, v_name in
    select * from (values
      ('eeeeeeee-0000-4000-8000-000000000001'::uuid, 'customer@wt.ros.test', 'WT Nina Walker'),
      ('eeeeeeee-0000-4000-8000-000000000002'::uuid, 'provider@wt.ros.test', 'WT Pat Provider'),
      ('eeeeeeee-0000-4000-8000-000000000003'::uuid, 'pending@wt.ros.test', 'WT Pete Pending'),
      ('eeeeeeee-0000-4000-8000-000000000004'::uuid, 'admin@wt.ros.test', 'WT Ada Admin'),
      ('eeeeeeee-0000-4000-8000-000000000005'::uuid, 'trades@wt.ros.test', 'WT Tia Trades'),
      ('eeeeeeee-0000-4000-8000-000000000006'::uuid, 'cleaner@wt.ros.test', 'WT Cal Cleaner')
    ) as t(id, email, full_name)
  loop
    insert into auth.users (
      id, instance_id, email, role, aud, encrypted_password, email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    )
    values (
      v_id,
      '00000000-0000-0000-0000-000000000000'::uuid,
      v_email,
      'authenticated',
      'authenticated',
      v_hash,
      now(),
      '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_name),
      now(),
      now()
    );
  end loop;
end;
$$;

-- The migration's trigger creates the profile on insert. This covers an
-- account that existed before the trigger, and keeps re-runs safe.
insert into public.profiles (id, full_name)
select u.id, coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), split_part(u.email, '@', 1))
from auth.users u
where u.email in (
  'customer@wt.ros.test',
  'provider@wt.ros.test',
  'pending@wt.ros.test',
  'admin@wt.ros.test',
  'trades@wt.ros.test',
  'cleaner@wt.ros.test'
)
on conflict (id) do nothing;

update public.profiles
set role = 'admin'
where id = 'eeeeeeee-0000-4000-8000-000000000004';

-- ---------------------------------------------------------------------------
-- Provider profiles
--
-- Pat is approved and covers G12 and Woodwork and joinery, which is the
-- category the walkthrough job uses. Pete is still under review, so the
-- walkthrough can show what that stage looks like.
-- ---------------------------------------------------------------------------

insert into public.provider_profiles (
  user_id, provider_type, display_name, bio, service_districts, price_note,
  status, declaration_accepted_at
)
values
  (
    'eeeeeeee-0000-4000-8000-000000000002',
    'individual',
    'WT Pat Provider',
    'Walkthrough provider. Does small woodwork repairs around the West End.',
    array['G12'],
    'From 40',
    'approved',
    now()
  ),
  (
    'eeeeeeee-0000-4000-8000-000000000003',
    'individual',
    'WT Pete Pending',
    'Walkthrough applicant waiting for review.',
    array['G12'],
    'From 45',
    'pending',
    now()
  )
on conflict (user_id) do update
set display_name = excluded.display_name,
    service_districts = excluded.service_districts,
    status = excluded.status;

insert into public.provider_services (provider_id, category_id)
values
  ('eeeeeeee-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111113'),
  ('eeeeeeee-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111113')
on conflict (provider_id, category_id) do nothing;

-- ---------------------------------------------------------------------------
-- The walkthrough job
--
-- A completed job with an accepted offer and a review, so the ratings, the
-- review prompts and the job history all have something to show before the
-- walkthrough starts.
--
-- The job and the offer reference each other, so they are written in the
-- same order the app writes them: the job first, then the offer, then the
-- acceptance, then the completion.
-- ---------------------------------------------------------------------------

insert into public.job_requests (
  id, customer_id, category_id, title, description, postcode, postcode_district,
  timeframe, status, created_at, updated_at
)
values (
  'eeeeeeee-0000-4000-8000-000000000101',
  'eeeeeeee-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111113',
  'WT Fix a wobbly dining chair',
  'The legs on a wooden dining chair have come loose and need tightening.',
  'G12 8QQ',
  'G12',
  'this_week',
  'open',
  now() - interval '10 days',
  now() - interval '10 days'
)
on conflict (id) do update
set title = excluded.title,
    description = excluded.description,
    postcode = excluded.postcode,
    postcode_district = excluded.postcode_district;

insert into public.provider_offers (
  id, job_id, provider_id, message, indicative_price_pence, estimated_timeframe,
  status, created_at, updated_at
)
values (
  'eeeeeeee-0000-4000-8000-000000000201',
  'eeeeeeee-0000-4000-8000-000000000101',
  'eeeeeeee-0000-4000-8000-000000000002',
  'WT Offer: I can tighten the legs and check the joints this week.',
  4500,
  'This week',
  'submitted',
  now() - interval '8 days',
  now() - interval '8 days'
)
on conflict (id) do update
set message = excluded.message,
    indicative_price_pence = excluded.indicative_price_pence;

-- Accepting the offer closes the job and points it at the accepted offer.
-- This is the same function the app calls, so the record is identical to a
-- real accepted job.
select public.accept_offer('eeeeeeee-0000-4000-8000-000000000201');

-- The customer marks the work complete, which is what unlocks the reviews.
update public.job_requests
set completed_at = now() - interval '2 days'
where id = 'eeeeeeee-0000-4000-8000-000000000101';

-- The customer has already reviewed the provider, so the rating and the
-- written review are visible straight away.
insert into public.reviews (
  id, job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment, created_at
)
values (
  'eeeeeeee-0000-4000-8000-000000000301',
  'eeeeeeee-0000-4000-8000-000000000101',
  'eeeeeeee-0000-4000-8000-000000000001',
  'eeeeeeee-0000-4000-8000-000000000002',
  'customer',
  5,
  'WT Review: arrived on time and fixed the chair properly.',
  now() - interval '1 day'
)
on conflict (id) do update
set rating = excluded.rating,
    comment = excluded.comment;

-- ---------------------------------------------------------------------------
-- A job waiting for offers, so the provider has something to offer on
-- ---------------------------------------------------------------------------

insert into public.job_requests (
  id, customer_id, category_id, title, description, postcode, postcode_district,
  timeframe, status, created_at, updated_at
)
values (
  'eeeeeeee-0000-4000-8000-000000000102',
  'eeeeeeee-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111113',
  'WT Build a floating shelf',
  'I would like a floating shelf fitted in the living room.',
  'G12 8QQ',
  'G12',
  'this_week',
  'open',
  now() - interval '1 day',
  now() - interval '1 day'
)
on conflict (id) do nothing;
