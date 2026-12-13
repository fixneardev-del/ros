-- Client demo data for the standard test accounts.
--
-- This file fills every dashboard with realistic activity so a client can sign
-- in as the customer, provider or admin and understand what the product does.
-- It is idempotent: running it again refreshes the same rows instead of
-- creating duplicates.
--
-- Sign-in details (password is the same for every account):
--
--   customer@example.com   / password123   Nina Customer
--   provider@example.com   / password123   Petra Provider (approved)
--   admin@example.com      / password123   Admin Person
--   callum@example.com     / password123   Callum Customer
--   pending@example.com    / password123   Pau Pending (application under review)
--   trades@example.com     / password123   Tia Trades (approved business)
--   cleaner@example.com    / password123   Cal Cleaner (approved)
--
-- What it creates:
--   * customer and provider notifications, read and unread
--   * jobs in every state: open, receiving offers, accepted, completed,
--     cancelled, removed, and closed with no match
--   * offers in every state: submitted, accepted, declined and withdrawn
--   * reviews in both directions on completed jobs
--   * community posts, including a pinned post, a hidden post and a reported one
--   * reports, waitlist signups, contact messages and the audit trail
--   * analytics events and email delivery history for the admin dashboard
--
-- The records use fixed ids, so the file can be re-run safely. It only owns the
-- rows with those ids. It does not delete real customer data outside them.
--
-- It also sets the analytics provider to first-party so the admin Analytics
-- tab has something to show. Set it back to off in Admin > Settings if you do
-- not want the demo project to record first-party analytics.
--
-- Run it with scripts/load-demo-data.sh, or paste this file into the Supabase
-- SQL editor after the migrations and seed have been applied.

do $demo$
declare
  v_hash text;
  v_existing uuid;
  v_id uuid;
  v_email text;
  v_name text;

  v_customer uuid;
  v_provider uuid;
  v_admin uuid;
  v_callum uuid;
  v_pending uuid;
  v_trades uuid;
  v_cleaner uuid;

  v_cat_furniture uuid := '11111111-1111-4111-8111-111111111111';
  v_cat_upholstery uuid := '11111111-1111-4111-8111-111111111112';
  v_cat_woodwork uuid := '11111111-1111-4111-8111-111111111113';
  v_cat_zip uuid := '22222222-2222-4222-8222-222222222223';
  v_cat_hemming uuid := '22222222-2222-4222-8222-222222222224';
  v_cat_flatpack uuid := '44444444-4444-4444-8444-444444444445';
  v_cat_small_fixes uuid := '44444444-4444-4444-8444-444444444446';
  v_cat_declutter uuid := '55555555-5555-4555-8555-555555555555';
  v_cat_garden uuid := '66666666-6666-4666-8666-666666666667';

  v_job_open uuid := 'cccccccc-0000-4000-8000-000000000001';
  v_job_shelves uuid := 'cccccccc-0000-4000-8000-000000000002';
  v_job_stool uuid := 'cccccccc-0000-4000-8000-000000000003';
  v_job_wardrobe uuid := 'cccccccc-0000-4000-8000-000000000004';
  v_job_cabinet uuid := 'cccccccc-0000-4000-8000-000000000005';
  v_job_armchair uuid := 'cccccccc-0000-4000-8000-000000000006';
  v_job_jeans uuid := 'cccccccc-0000-4000-8000-000000000007';
  v_job_bedroom uuid := 'cccccccc-0000-4000-8000-000000000008';
  v_job_garden uuid := 'cccccccc-0000-4000-8000-000000000009';
  v_job_tap uuid := 'cccccccc-0000-4000-8000-000000000010';
  v_job_shelf uuid := 'cccccccc-0000-4000-8000-000000000011';
  v_job_cushion uuid := 'cccccccc-0000-4000-8000-000000000012';
  v_job_table uuid := 'cccccccc-0000-4000-8000-000000000013';
  v_job_bookcase uuid := 'cccccccc-0000-4000-8000-000000000014';
  v_job_bath uuid := 'cccccccc-0000-4000-8000-000000000015';

  v_offer_chair_petra uuid := 'dddddddd-0000-4000-8000-000000000001';
  v_offer_chair_tia uuid := 'dddddddd-0000-4000-8000-000000000002';
  v_offer_stool_petra uuid := 'dddddddd-0000-4000-8000-000000000003';
  v_offer_stool_tia uuid := 'dddddddd-0000-4000-8000-000000000004';
  v_offer_wardrobe_tia uuid := 'dddddddd-0000-4000-8000-000000000005';
  v_offer_wardrobe_petra uuid := 'dddddddd-0000-4000-8000-000000000006';
  v_offer_cabinet_petra uuid := 'dddddddd-0000-4000-8000-000000000007';
  v_offer_bedroom_cal uuid := 'dddddddd-0000-4000-8000-000000000008';
  v_offer_garden_cal uuid := 'dddddddd-0000-4000-8000-000000000009';
  v_offer_shelf_petra uuid := 'dddddddd-0000-4000-8000-000000000010';
  v_offer_shelf_tia uuid := 'dddddddd-0000-4000-8000-000000000011';
  v_offer_table_petra uuid := 'dddddddd-0000-4000-8000-000000000012';
  v_offer_bookcase_petra uuid := 'dddddddd-0000-4000-8000-000000000013';
  v_offer_bookcase_tia uuid := 'dddddddd-0000-4000-8000-000000000014';

  v_post_recommend uuid := 'c0000000-0000-4000-8000-000000000001';
  v_post_quote uuid := 'c0000000-0000-4000-8000-000000000002';
  v_post_chair uuid := 'c0000000-0000-4000-8000-000000000003';
  v_post_declutter uuid := 'c0000000-0000-4000-8000-000000000004';
  v_post_removal uuid := 'c0000000-0000-4000-8000-000000000005';
  v_post_noshow uuid := 'c0000000-0000-4000-8000-000000000006';

  v_report_provider uuid := 'b0000000-0000-4000-8000-000000000001';
  v_report_post uuid := 'b0000000-0000-4000-8000-000000000002';
  v_report_job uuid := 'b0000000-0000-4000-8000-000000000003';
  v_report_tia uuid := 'b0000000-0000-4000-8000-000000000004';

  i int;
begin
  -- -------------------------------------------------------------------------
  -- Accounts and profiles
  -- -------------------------------------------------------------------------
  -- The demo accounts can already exist (the hosted project has the original
  -- three). Create only the missing ones and refresh every demo password so the
  -- credentials in the header always work.
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'extensions' and p.proname = 'crypt'
  ) then
    execute $q$select extensions.crypt('password123', extensions.gen_salt('bf'))$q$
      into v_hash;
  else
    execute $q$select public.crypt('password123', public.gen_salt('bf'))$q$
      into v_hash;
  end if;

  for v_id, v_email, v_name in
    select *
    from (values
      ('bbbbbbbb-0000-4000-8000-000000000001'::uuid, 'customer@example.com', 'Nina Customer'),
      ('bbbbbbbb-0000-4000-8000-000000000002'::uuid, 'callum@example.com', 'Callum Customer'),
      ('bbbbbbbb-0000-4000-8000-000000000003'::uuid, 'pending@example.com', 'Pau Pending'),
      ('bbbbbbbb-0000-4000-8000-000000000004'::uuid, 'provider@example.com', 'Petra Provider'),
      ('bbbbbbbb-0000-4000-8000-000000000005'::uuid, 'admin@example.com', 'Admin Person'),
      ('bbbbbbbb-0000-4000-8000-000000000006'::uuid, 'trades@example.com', 'Tia Trades'),
      ('bbbbbbbb-0000-4000-8000-000000000007'::uuid, 'cleaner@example.com', 'Cal Cleaner')
    ) as accounts(id, email, full_name)
  loop
    select id into v_existing from auth.users where email = v_email;

    if v_existing is null then
      insert into auth.users (
        id, instance_id, email, role, aud, encrypted_password,
        email_confirmed_at, confirmation_token, recovery_token,
        email_change_token_new, email_change, raw_app_meta_data,
        raw_user_meta_data, created_at, updated_at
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
        now(), now()
      );
    else
      update auth.users
      set encrypted_password = v_hash,
          email_confirmed_at = coalesce(email_confirmed_at, now()),
          confirmation_token = '',
          recovery_token = '',
          email_change_token_new = '',
          email_change = '',
          raw_app_meta_data =
            coalesce(raw_app_meta_data, '{}'::jsonb)
            || '{"provider":"email","providers":["email"]}'::jsonb,
          raw_user_meta_data =
            coalesce(raw_user_meta_data, '{}'::jsonb)
            || jsonb_build_object('full_name', v_name),
          updated_at = now()
      where id = v_existing;
    end if;
  end loop;

  select id into v_customer from auth.users where email = 'customer@example.com';
  select id into v_callum from auth.users where email = 'callum@example.com';
  select id into v_pending from auth.users where email = 'pending@example.com';
  select id into v_provider from auth.users where email = 'provider@example.com';
  select id into v_admin from auth.users where email = 'admin@example.com';
  select id into v_trades from auth.users where email = 'trades@example.com';
  select id into v_cleaner from auth.users where email = 'cleaner@example.com';

  if v_customer is null or v_provider is null or v_admin is null then
    raise exception 'The demo accounts could not be created.';
  end if;

  insert into public.profiles (
    id, role, full_name, phone, active_dashboard, is_test, is_suspended
  )
  select
    u.id,
    v.role::public.app_role,
    v.full_name,
    v.phone,
    v.active_dashboard,
    false,
    false
  from (values
    ('customer@example.com', 'user', 'Nina Customer', '07700 900123', 'customer'),
    ('callum@example.com', 'user', 'Callum Customer', '07700 900124', 'customer'),
    ('pending@example.com', 'user', 'Pau Pending', '07700 900125', 'customer'),
    ('provider@example.com', 'user', 'Petra Provider', '07700 900126', 'provider'),
    ('admin@example.com', 'admin', 'Admin Person', '07700 900127', 'customer'),
    ('trades@example.com', 'user', 'Tia Trades', '07700 900128', 'provider'),
    ('cleaner@example.com', 'user', 'Cal Cleaner', '07700 900129', 'provider')
  ) as v(email, role, full_name, phone, active_dashboard)
  join auth.users u on u.email = v.email
  on conflict (id) do update set
    role = excluded.role,
    full_name = excluded.full_name,
    phone = excluded.phone,
    active_dashboard = excluded.active_dashboard,
    is_test = false,
    is_suspended = false,
    suspended_by = null,
    suspended_at = null,
    updated_at = now();

  -- -------------------------------------------------------------------------
  -- Approved and pending providers
  -- -------------------------------------------------------------------------
  insert into public.provider_profiles (
    user_id, provider_type, display_name, business_name, bio, service_districts,
    price_note, status, rejection_reason, needs_more_info_note,
    declaration_accepted_at, reviewed_by, reviewed_at, suspended_by, suspended_at,
    created_at, updated_at
  )
  values
    (
      v_provider, 'sole_trader', 'Petra Provider', null,
      'I repair and restore small furniture, fit shelves and take on the practical jobs that need a careful pair of hands. I have been working in Glasgow for eight years and I am happy to explain the options before any work starts.',
      array['G11', 'G12', 'G3'],
      'Small repairs from £35. Materials are agreed before work starts.',
      'approved', null, null,
      now() - interval '45 days', v_admin, now() - interval '44 days', null, null,
      now() - interval '46 days', now() - interval '44 days'
    ),
    (
      v_trades, 'business', 'Tia Trades', 'Tia Trades',
      'A small two-person team covering woodwork, flat-pack assembly and small home fixes. We work evenings and weekends and always leave the space tidy.',
      array['G11', 'G12', 'G20'],
      'Hourly rate from £30. Two-hour minimum for assembly jobs.',
      'approved', null, null,
      now() - interval '38 days', v_admin, now() - interval '37 days', null, null,
      now() - interval '39 days', now() - interval '37 days'
    ),
    (
      v_cleaner, 'sole_trader', 'Cal Cleaner', 'Cal Cleaner',
      'I help with decluttering, garden tidy-ups and the jobs that feel too big to start alone. I can take donations and recycling away as part of the visit.',
      array['G3', 'G4', 'G12'],
      'Half-day sessions from £60. Waste removal is quoted separately.',
      'approved', null, null,
      now() - interval '30 days', v_admin, now() - interval '29 days', null, null,
      now() - interval '31 days', now() - interval '29 days'
    ),
    (
      v_pending, 'sole_trader', 'Pau Alters', null,
      'I offer clothing alterations, zip replacements and small repairs from home. I am just getting set up and would like to help people in the West End.',
      array['G11', 'G12'],
      'From £15 for a hem. Quotes depend on the fabric and the finish.',
      'pending', null, 'Please add a photo of your insurance certificate so we can finish the review.',
      now() - interval '5 days', null, null, null, null,
      now() - interval '4 days', now() - interval '2 days'
    )
  on conflict (user_id) do update set
    provider_type = excluded.provider_type,
    display_name = excluded.display_name,
    business_name = excluded.business_name,
    bio = excluded.bio,
    service_districts = excluded.service_districts,
    price_note = excluded.price_note,
    status = excluded.status,
    rejection_reason = excluded.rejection_reason,
    needs_more_info_note = excluded.needs_more_info_note,
    declaration_accepted_at = excluded.declaration_accepted_at,
    reviewed_by = excluded.reviewed_by,
    reviewed_at = excluded.reviewed_at,
    suspended_by = excluded.suspended_by,
    suspended_at = excluded.suspended_at,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;

  delete from public.provider_services
  where provider_id in (v_provider, v_trades, v_cleaner, v_pending);

  insert into public.provider_services (provider_id, category_id)
  values
    (v_provider, v_cat_furniture),
    (v_provider, v_cat_upholstery),
    (v_provider, v_cat_woodwork),
    (v_provider, v_cat_flatpack),
    (v_provider, v_cat_small_fixes),
    (v_trades, v_cat_woodwork),
    (v_trades, v_cat_flatpack),
    (v_trades, v_cat_small_fixes),
    (v_trades, v_cat_garden),
    (v_cleaner, v_cat_declutter),
    (v_cleaner, v_cat_garden),
    (v_pending, v_cat_zip),
    (v_pending, v_cat_hemming);

  -- -------------------------------------------------------------------------
  -- Jobs
  -- -------------------------------------------------------------------------
  -- Clear the offers and reviews that belong to these demo jobs so a re-run
  -- cannot leave an old accepted offer behind. The jobs themselves are upserted.
  update public.job_requests
  set accepted_offer_id = null
  where id in (
    v_job_open, v_job_shelves, v_job_stool, v_job_wardrobe, v_job_cabinet,
    v_job_armchair, v_job_jeans, v_job_bedroom, v_job_garden, v_job_tap,
    v_job_shelf, v_job_cushion, v_job_table, v_job_bookcase, v_job_bath
  );

  delete from public.provider_offers
  where job_id in (
    v_job_open, v_job_shelves, v_job_stool, v_job_wardrobe, v_job_cabinet,
    v_job_armchair, v_job_jeans, v_job_bedroom, v_job_garden, v_job_tap,
    v_job_shelf, v_job_cushion, v_job_table, v_job_bookcase, v_job_bath
  )
  or id in (
    v_offer_chair_petra, v_offer_chair_tia, v_offer_stool_petra,
    v_offer_stool_tia, v_offer_wardrobe_tia, v_offer_wardrobe_petra,
    v_offer_cabinet_petra, v_offer_bedroom_cal, v_offer_garden_cal,
    v_offer_shelf_petra, v_offer_shelf_tia, v_offer_table_petra,
    v_offer_bookcase_petra, v_offer_bookcase_tia
  );

  delete from public.reviews
  where job_id in (v_job_stool, v_job_shelf);

  insert into public.job_requests (
    id, customer_id, category_id, title, description, postcode,
    postcode_district, timeframe, status, accepted_offer_id, cancelled_at,
    completed_at, removed_reason, removed_by, removed_at, created_at, updated_at
  )
  values
    (
      v_job_open, v_customer, v_cat_woodwork,
      'Repair a wobbly dining chair',
      'The joints on one side have come loose and the seat rocks when you sit on it. It is a solid oak chair and I would like it repaired rather than replaced. I can send a photo of the loose joint.',
      'G12 8QQ', 'G12', 'This week', 'receiving_offers', null, null, null, null, null, null,
      now() - interval '2 days', now() - interval '1 day'
    ),
    (
      v_job_shelves, v_customer, v_cat_small_fixes,
      'Hang two shelves and a coat rail',
      'I have two wooden shelves and a coat rail ready to go. The walls are solid brick and I have the fixings. I need someone with the right drill and a level to get everything straight.',
      'G11 5AA', 'G11', 'This week', 'open', null, null, null, null, null, null,
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_job_stool, v_customer, v_cat_upholstery,
      'Reupholster a dining stool',
      'The seat pad is worn through and the foam has flattened. The wooden frame is solid and I would like to keep it. A neutral linen or cotton would work well with the other chairs.',
      'G12 8QQ', 'G12', 'This week', 'closed', null, null,
      now() - interval '3 days', null, null, null,
      now() - interval '8 days', now() - interval '3 days'
    ),
    (
      v_job_wardrobe, v_customer, v_cat_flatpack,
      'Build a flat-pack wardrobe',
      'Two-door wardrobe in three boxes. It needs building and securing to the wall. I have the brackets and the instructions. The room is cleared and ready.',
      'G12 8QQ', 'G12', 'This weekend', 'closed', null, null, null, null, null, null,
      now() - interval '5 days', now() - interval '2 days'
    ),
    (
      v_job_cabinet, v_customer, v_cat_woodwork,
      'Repair a kitchen cabinet door',
      'The top hinge has pulled out of the door and the door now hangs at an angle. I would like the holes filled and the hinge refitted, or a new hinge if that is the better fix.',
      'G12 9AA', 'G12', 'This week', 'closed', null,
      now() - interval '4 days', null, null, null, null,
      now() - interval '6 days', now() - interval '4 days'
    ),
    (
      v_job_armchair, v_customer, v_cat_furniture,
      'Remove a broken armchair',
      'An old armchair needs to go. One leg is broken and it is too big for the car. I am on the first floor with a lift.',
      'G12 8QQ', 'G12', 'Flexible', 'removed', null, null, null,
      'Duplicate of another job.', v_admin, now() - interval '7 days',
      now() - interval '9 days', now() - interval '7 days'
    ),
    (
      v_job_jeans, v_callum, v_cat_hemming,
      'Hem three pairs of jeans',
      'Three pairs of jeans need taking up. Two are regular denim and one is a heavier black pair. I am happy to pin them first or leave the length to you.',
      'G11 1AA', 'G11', 'Flexible', 'open', null, null, null, null, null, null,
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_job_bedroom, v_callum, v_cat_declutter,
      'Declutter a spare bedroom',
      'The spare room has become a dumping ground. I would like help sorting what to keep, what to donate and what to recycle, then a simple system for the things that stay.',
      'G3 7AA', 'G3', 'Flexible', 'receiving_offers', null, null, null, null, null, null,
      now() - interval '3 days', now() - interval '1 day'
    ),
    (
      v_job_garden, v_customer, v_cat_garden,
      'Tidy the back garden before winter',
      'The beds need weeding, the path needs clearing and there are a few shrubs that need cutting back. I have a green bin but no tools for the taller branches.',
      'G12 9AA', 'G12', 'Next week', 'receiving_offers', null, null, null, null, null, null,
      now() - interval '2 days', now() - interval '1 day'
    ),
    (
      v_job_tap, v_customer, v_cat_small_fixes,
      'Fix a dripping kitchen tap',
      'The cold tap drips constantly and the handle is stiff. I think it needs a new washer or cartridge, but I am not sure which. The water can be turned off under the sink.',
      'G12 8QQ', 'G12', 'This week', 'open', null, null, null, null, null, null,
      now() - interval '5 days', now() - interval '5 days'
    ),
    (
      v_job_shelf, v_callum, v_cat_woodwork,
      'Fit a floating shelf in the living room',
      'A 90cm floating shelf needs fitting above the sofa. The wall is plasterboard and I have the bracket and fixings. I would like it centred and level.',
      'G11 5AA', 'G11', 'This week', 'closed', null, null,
      now() - interval '2 days', null, null, null,
      now() - interval '14 days', now() - interval '2 days'
    ),
    (
      v_job_cushion, v_customer, v_cat_furniture,
      'Replace a sofa cushion cover',
      'One seat cushion cover has split along the seam. I would like it repaired if possible, or a close-match replacement if not. The sofa is a standard grey two-seater.',
      'G12 8QQ', 'G12', 'Flexible', 'open', null, null, null, null, null, null,
      now() - interval '8 days', now() - interval '8 days'
    ),
    (
      v_job_table, v_customer, v_cat_woodwork,
      'Sand and varnish a coffee table',
      'The top has water marks and a few scratches. I would like it sanded back and finished with a hard-wax oil. It is a solid wood table and can be moved to the hallway for the work.',
      'G12 8QQ', 'G12', 'This week', 'receiving_offers', null, null, null, null, null, null,
      now() - interval '1 day', now() - interval '12 hours'
    ),
    (
      v_job_bookcase, v_callum, v_cat_flatpack,
      'Assemble a two-door bookcase',
      'A flat-pack bookcase with two doors. All the parts are in the box. I need it built and the doors adjusted so they close properly.',
      'G11 1AA', 'G11', 'This week', 'receiving_offers', null, null, null, null, null, null,
      now() - interval '3 days', now() - interval '1 day'
    ),
    (
      v_job_bath, v_customer, v_cat_small_fixes,
      'Seal around the bath',
      'The sealant around the bath has gone black in places and needs removing and replacing. The bath is a standard acrylic bath and the tiles are ceramic.',
      'G12 8QQ', 'G12', 'This week', 'closed', null, null, null, null, null, null,
      now() - interval '20 days', now() - interval '10 days'
    )
  on conflict (id) do update set
    customer_id = excluded.customer_id,
    category_id = excluded.category_id,
    title = excluded.title,
    description = excluded.description,
    postcode = excluded.postcode,
    postcode_district = excluded.postcode_district,
    timeframe = excluded.timeframe,
    status = excluded.status,
    cancelled_at = excluded.cancelled_at,
    completed_at = excluded.completed_at,
    removed_reason = excluded.removed_reason,
    removed_by = excluded.removed_by,
    removed_at = excluded.removed_at,
    updated_at = excluded.updated_at;

  -- -------------------------------------------------------------------------
  -- Offers
  -- -------------------------------------------------------------------------
  insert into public.provider_offers (
    id, job_id, provider_id, message, indicative_price_pence,
    estimated_timeframe, status, created_at, updated_at
  )
  values
    (
      v_offer_chair_petra, v_job_open, v_provider,
      'I can re-glue both loose joints, clamp the frame overnight and check the other joints while I am there. The price includes the glue and a small touch-up to the finish.',
      4500, 'This week', 'submitted',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_offer_chair_tia, v_job_open, v_trades,
      'I can do this on Friday afternoon. I would take the chair back to the workshop for a proper clamp and return it the same day. I can match the existing oak colour.',
      5200, 'Friday afternoon', 'submitted',
      now() - interval '20 hours', now() - interval '20 hours'
    ),
    (
      v_offer_stool_petra, v_job_stool, v_provider,
      'I will replace the seat pad and foam, keep the original frame and finish the underside so it is neat. I have a neutral linen in stock and can send a photo before I cut it.',
      6000, 'Next week', 'accepted',
      now() - interval '5 days', now() - interval '3 days'
    ),
    (
      v_offer_stool_tia, v_job_stool, v_trades,
      'I can reupholster the stool in a neutral linen and replace the foam at the same time. Collection and delivery are included.',
      5500, 'Next week', 'declined',
      now() - interval '4 days', now() - interval '3 days'
    ),
    (
      v_offer_wardrobe_tia, v_job_wardrobe, v_trades,
      'We can build it and anchor it to the wall. We will take the packaging away and adjust the doors before we leave.',
      12000, 'This weekend', 'accepted',
      now() - interval '3 days', now() - interval '2 days'
    ),
    (
      v_offer_wardrobe_petra, v_job_wardrobe, v_provider,
      'I can assemble the wardrobe and fit the wall strap. I would need access to a socket for the drill and about two hours on site.',
      13500, 'This weekend', 'declined',
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      v_offer_cabinet_petra, v_job_cabinet, v_provider,
      'I can fill the old screw holes, refit the hinge and adjust the door so it closes cleanly. If the door is split I will let you know before doing anything else.',
      3500, 'This week', 'withdrawn',
      now() - interval '4 days', now() - interval '4 days'
    ),
    (
      v_offer_bedroom_cal, v_job_bedroom, v_cleaner,
      'I can spend a morning sorting the room with you, bag the donations and take them to the local charity shop. We can set up a simple storage system before I leave.',
      8000, 'Next week', 'submitted',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_offer_garden_cal, v_job_garden, v_cleaner,
      'I can weed the beds, clear the path, cut back the shrubs and bag the green waste. I have my own tools and can take the bags away.',
      6500, 'Saturday morning', 'submitted',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_offer_shelf_petra, v_job_shelf, v_provider,
      'I can fit the shelf with the bracket you have, check for pipes and cables first and make good the wall afterwards. I will bring a laser level.',
      5000, 'This week', 'accepted',
      now() - interval '12 days', now() - interval '2 days'
    ),
    (
      v_offer_shelf_tia, v_job_shelf, v_trades,
      'I can fit it on Thursday morning. If the plasterboard needs different fixings I will pick them up on the way.',
      4800, 'Thursday morning', 'declined',
      now() - interval '11 days', now() - interval '2 days'
    ),
    (
      v_offer_table_petra, v_job_table, v_provider,
      'I can sand it back, raise the grain and finish it with a hard-wax oil. I would need the table for two days so the finish can cure properly.',
      4000, 'Next week', 'submitted',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      v_offer_bookcase_petra, v_job_bookcase, v_provider,
      'I can build it and adjust the doors so they sit square. I will take the packaging away with me.',
      5500, 'This week', 'submitted',
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      v_offer_bookcase_tia, v_job_bookcase, v_trades,
      'I can do this on Saturday morning. I will build it, check the doors and anchor it if you would like it fixed to the wall.',
      5800, 'Saturday morning', 'submitted',
      now() - interval '1 day', now() - interval '1 day'
    )
  on conflict (id) do update set
    job_id = excluded.job_id,
    provider_id = excluded.provider_id,
    message = excluded.message,
    indicative_price_pence = excluded.indicative_price_pence,
    estimated_timeframe = excluded.estimated_timeframe,
    status = excluded.status,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;

  update public.job_requests
  set accepted_offer_id = v_offer_stool_petra
  where id = v_job_stool;

  update public.job_requests
  set accepted_offer_id = v_offer_wardrobe_tia
  where id = v_job_wardrobe;

  update public.job_requests
  set accepted_offer_id = v_offer_shelf_petra
  where id = v_job_shelf;

  -- -------------------------------------------------------------------------
  -- Reviews on the completed jobs
  -- -------------------------------------------------------------------------
  insert into public.reviews (
    id, job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment,
    created_at, updated_at
  )
  values
    (
      'e0000000-0000-4000-8000-000000000001', v_job_stool, v_customer,
      v_provider, 'customer', 5,
      'Petra was punctual, explained the fabric choice and the stool looks better than it did when it was new. She also tightened a loose screw in the frame without being asked.',
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      'e0000000-0000-4000-8000-000000000002', v_job_stool, v_provider,
      v_customer, 'provider', 5,
      'Nina had the stool ready and was clear about the finish she wanted. A straightforward job in a friendly home.',
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      'e0000000-0000-4000-8000-000000000003', v_job_shelf, v_callum,
      v_provider, 'customer', 5,
      'The shelf is level, the wall is tidy and Petra checked for cables before drilling. She also left the room cleaner than she found it.',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      'e0000000-0000-4000-8000-000000000004', v_job_shelf, v_provider,
      v_callum, 'provider', 4,
      'Callum had the fixings ready and was easy to work with. The wall needed a little extra prep, which we agreed before starting.',
      now() - interval '1 day', now() - interval '1 day'
    )
  on conflict (job_id, reviewer_id) do update set
    rating = excluded.rating,
    comment = excluded.comment,
    updated_at = excluded.updated_at;

  -- -------------------------------------------------------------------------
  -- Community
  -- -------------------------------------------------------------------------
  insert into public.community_posts (
    id, author_id, title, body, kind, postcode_district, is_hidden,
    is_pinned, district, created_at, updated_at
  )
  values
    (
      v_post_recommend, v_customer,
      'Can anyone recommend a reupholsterer?',
      'I have a dining stool that needs a new seat pad and I would rather repair it than replace it. Has anyone used someone local they would recommend? I am in G12.',
      'question', 'G12', false, true, 'G12',
      now() - interval '5 days', now() - interval '5 days'
    ),
    (
      v_post_quote, v_callum,
      'Tip: get the quote in writing',
      'A small thing that has saved me twice now: ask for the quote and what it includes in a message before work starts. It makes it much easier to compare offers and there are no surprises later.',
      'tip', 'G11', false, false, 'G11',
      now() - interval '4 days', now() - interval '4 days'
    ),
    (
      v_post_chair, v_provider,
      'How I fixed a wobbly chair in half an hour',
      'The joints had dried out, so I cleaned the old glue away, applied fresh glue, clamped it and left it overnight. The important part is checking the other joints while the chair is upside down. Happy to answer questions if anyone is trying the same repair.',
      'experience', 'G12', false, false, 'G12',
      now() - interval '3 days', now() - interval '3 days'
    ),
    (
      v_post_declutter, v_cleaner,
      'Best way to declutter a spare room?',
      'I am helping a neighbour with a spare room that has become a dumping ground. What works best for you: sort everything into keep/donate/recycle first, or work one corner at a time?',
      'question', 'G3', false, false, 'G3',
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      v_post_removal, v_customer,
      'Cheap removal company wanted',
      'I need a van and two people this weekend. Message me for a price. I can do same-day collection and I am flexible on time. Call or text any time. This is a business advert and I can travel across Glasgow.',
      'question', 'G12', true, false, 'G12',
      now() - interval '6 days', now() - interval '6 days'
    ),
    (
      v_post_noshow, v_callum,
      'Warning about a no-show',
      'I booked a provider for a small job last week and they did not turn up. I have not named anyone here, but I wanted to remind people to agree a start time in the app so there is a record. Has anyone else had this?',
      'experience', 'G11', false, false, 'G11',
      now() - interval '1 day', now() - interval '1 day'
    )
  on conflict (id) do update set
    author_id = excluded.author_id,
    title = excluded.title,
    body = excluded.body,
    kind = excluded.kind,
    postcode_district = excluded.postcode_district,
    is_hidden = excluded.is_hidden,
    is_pinned = excluded.is_pinned,
    district = excluded.district,
    updated_at = excluded.updated_at;

  insert into public.community_moderation (
    id, post_id, actor_id, action, reason, created_at
  )
  values
    (
      'c1000000-0000-4000-8000-000000000001', v_post_removal, v_admin,
      'hidden', 'Post is an advert rather than a local question.', now() - interval '6 days'
    ),
    (
      'c1000000-0000-4000-8000-000000000002', v_post_recommend, v_admin,
      'pinned', 'Useful local question with a clear recommendation.', now() - interval '5 days'
    )
  on conflict (id) do update set
    post_id = excluded.post_id,
    actor_id = excluded.actor_id,
    action = excluded.action,
    reason = excluded.reason,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Reports
  -- -------------------------------------------------------------------------
  insert into public.reports (
    id, reporter_id, target_type, target_id, reason, status, priority,
    assigned_to, created_at
  )
  values
    (
      v_report_provider, v_customer, 'provider', v_provider,
      'The provider did not arrive at the agreed time and I could not get a reply. I would like someone to check what happened before I leave a review.',
      'open', 'high', v_admin, now() - interval '3 days'
    ),
    (
      v_report_post, v_callum, 'community_post', v_post_noshow,
      'This post describes a local provider without naming them, but the details could identify the person. Please review it.',
      'open', 'normal', null, now() - interval '1 day'
    ),
    (
      v_report_job, v_customer, 'job', v_job_cabinet,
      'The job description changed after I had already offered and the customer asked me to do extra work for the same price.',
      'reviewed', 'low', v_admin, now() - interval '9 days'
    ),
    (
      v_report_tia, v_callum, 'provider', v_trades,
      'The profile photo looks like it was taken from another company website. I wanted to flag it for a check.',
      'dismissed', 'low', v_admin, now() - interval '12 days'
    )
  on conflict (id) do update set
    reporter_id = excluded.reporter_id,
    target_type = excluded.target_type,
    target_id = excluded.target_id,
    reason = excluded.reason,
    status = excluded.status,
    priority = excluded.priority,
    assigned_to = excluded.assigned_to,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Waitlist
  -- -------------------------------------------------------------------------
  insert into public.interest_signups (
    id, email, postcode, service, district, created_at
  )
  values
    ('b1000000-0000-4000-8000-000000000001', 'maya@example.com', 'G1 1AA', 'Furniture repair and refurbishment', 'G1', now() - interval '2 days'),
    ('b1000000-0000-4000-8000-000000000002', 'tom@example.com', 'G2 4AA', 'Small home fixes', 'G2', now() - interval '4 days'),
    ('b1000000-0000-4000-8000-000000000003', 'aisha@example.com', 'G3 7AA', 'Clothing alterations and repair', 'G3', now() - interval '6 days'),
    ('b1000000-0000-4000-8000-000000000004', 'brian@example.com', 'G20 6AA', 'Gardening and outdoor help', 'G20', now() - interval '8 days'),
    ('b1000000-0000-4000-8000-000000000005', 'lena@example.com', 'G11 5AA', 'Upholstery', 'G11', now() - interval '10 days'),
    ('b1000000-0000-4000-8000-000000000006', 'owen@example.com', 'G12 8QQ', 'Flat-pack assembly', 'G12', now() - interval '12 days'),
    ('b1000000-0000-4000-8000-000000000007', 'priya@example.com', 'G13 1AA', 'Decluttering and organising', 'G13', now() - interval '15 days'),
    ('b1000000-0000-4000-8000-000000000008', 'sofia@example.com', 'G14 9AA', 'Hair braiding and styling', 'G14', now() - interval '18 days')
  on conflict (id) do update set
    email = excluded.email,
    postcode = excluded.postcode,
    service = excluded.service,
    district = excluded.district,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Support inbox
  -- -------------------------------------------------------------------------
  insert into public.contact_messages (
    id, name, email, subject, message, status, source, to_email, from_name,
    reply, replied_at, replied_by, created_at
  )
  values
    (
      'b2000000-0000-4000-8000-000000000001', 'Laura Fraser',
      'laura@example.com', 'Do providers need insurance?',
      'I am about to accept an offer for a small repair and I cannot see whether the provider has insurance on their profile. Can you tell me how that works?',
      'new', 'form', null, null, null, null, null, now() - interval '1 day'
    ),
    (
      'b2000000-0000-4000-8000-000000000002', 'Marcus Reid',
      'marcus@example.com', 'Re: booking a furniture repair',
      'I replied to the last message but I am not sure it reached you. I would like to change the postcode on my job from G12 to G11. Can you help?',
      'new', 'email', 'support@hireros.com', 'Marcus Reid', null, null, null,
      now() - interval '3 hours'
    ),
    (
      'b2000000-0000-4000-8000-000000000003', 'Priya Shah',
      'priya@example.com', 'Changing my job postcode',
      'I posted a job with the wrong postcode. Is it possible to edit it, or should I cancel and post again?',
      'replied', 'form', null, null,
      'You can edit the postcode from the job page while the job is still open. If you get stuck, reply here and we will sort it out.',
      now() - interval '2 days', v_admin, now() - interval '4 days'
    ),
    (
      'b2000000-0000-4000-8000-000000000004', 'Sophie Bell',
      'sophie@example.com', 'Provider account question',
      'I applied as a provider last month and I have not heard back. Is there anything else you need from me?',
      'closed', 'form', null, null, null, null, null, now() - interval '7 days'
    )
  on conflict (id) do update set
    name = excluded.name,
    email = excluded.email,
    subject = excluded.subject,
    message = excluded.message,
    status = excluded.status,
    source = excluded.source,
    to_email = excluded.to_email,
    from_name = excluded.from_name,
    reply = excluded.reply,
    replied_at = excluded.replied_at,
    replied_by = excluded.replied_by,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Audit trail
  -- -------------------------------------------------------------------------
  insert into public.audit_log (
    id, actor_id, action, entity_type, entity_id, metadata, previous_value,
    new_value, created_at
  )
  values
    (
      'b3000000-0000-4000-8000-000000000001', v_admin,
      'provider.approved', 'provider', v_provider,
      '{"extraChecksConfirmed": false}'::jsonb, null, null,
      now() - interval '44 days'
    ),
    (
      'b3000000-0000-4000-8000-000000000002', v_admin,
      'job.removed', 'job', v_job_armchair,
      '{"reason": "Duplicate of another job."}'::jsonb, null, null,
      now() - interval '7 days'
    ),
    (
      'b3000000-0000-4000-8000-000000000003', v_admin,
      'provider.more_info_requested', 'provider', v_pending,
      '{"note": "Please add a photo of your insurance certificate."}'::jsonb,
      null, null, now() - interval '2 days'
    ),
    (
      'b3000000-0000-4000-8000-000000000004', v_admin,
      'community.post.hidden', 'community_post', v_post_removal,
      '{"reason": "Post is an advert rather than a local question."}'::jsonb,
      null, null, now() - interval '6 days'
    ),
    (
      'b3000000-0000-4000-8000-000000000005', v_admin,
      'report.reviewed', 'report', v_report_job,
      '{"status": "reviewed"}'::jsonb, null, null,
      now() - interval '9 days'
    ),
    (
      'b3000000-0000-4000-8000-000000000006', v_admin,
      'contact_message.replied', 'contact_message',
      'b2000000-0000-4000-8000-000000000003'::uuid,
      '{"status": "replied"}'::jsonb, null, null,
      now() - interval '2 days'
    )
  on conflict (id) do update set
    actor_id = excluded.actor_id,
    action = excluded.action,
    entity_type = excluded.entity_type,
    entity_id = excluded.entity_id,
    metadata = excluded.metadata,
    previous_value = excluded.previous_value,
    new_value = excluded.new_value,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Email campaigns and delivery history
  -- -------------------------------------------------------------------------
  insert into public.email_campaigns (
    id, created_by, sender_name, sender_email, subject, heading, body,
    cta_label, cta_url, audience, status, recipient_count, delivered_count,
    failed_count, created_at, sent_at
  )
  values
    (
      'b4000000-0000-4000-8000-000000000001', v_admin, 'Repairs and Other Services',
      'info@hireros.com', 'A calmer way to find local help',
      'Find trusted local help',
      'There are people in your area who can help with the small jobs that never quite get done. Post a job, compare offers and choose the person who feels right.',
      'Browse services', 'https://ros-jet.vercel.app/search',
      'marketing_opt_in', 'sent', 2, 2, 0,
      now() - interval '10 days', now() - interval '10 days'
    ),
    (
      'b4000000-0000-4000-8000-000000000002', v_admin, 'Repairs and Other Services',
      'info@hireros.com', 'New this month: more ways to get help at home',
      'More ways to get help at home',
      'We have added more ways to get help with clothing repairs, flat-pack furniture and garden tidy-ups. Have a look at what is available near you.',
      'See what is new', 'https://ros-jet.vercel.app',
      'all_customers', 'draft', 0, 0, 0,
      now() - interval '1 day', null
    ),
    (
      'b4000000-0000-4000-8000-000000000003', v_admin, 'Repairs and Other Services',
      'info@hireros.com', 'Five small jobs worth doing before winter',
      'Five small jobs worth doing before winter',
      'A dripping tap, a loose shelf and a draughty door are easier to fix now than in the middle of winter. Here is a short checklist to get started.',
      'Post a job', 'https://ros-jet.vercel.app/post-job',
      'marketing_opt_in', 'partially_sent', 3, 2, 1,
      now() - interval '14 days', now() - interval '14 days'
    )
  on conflict (id) do update set
    created_by = excluded.created_by,
    sender_name = excluded.sender_name,
    sender_email = excluded.sender_email,
    subject = excluded.subject,
    heading = excluded.heading,
    body = excluded.body,
    cta_label = excluded.cta_label,
    cta_url = excluded.cta_url,
    audience = excluded.audience,
    status = excluded.status,
    recipient_count = excluded.recipient_count,
    delivered_count = excluded.delivered_count,
    failed_count = excluded.failed_count,
    created_at = excluded.created_at,
    sent_at = excluded.sent_at;

  -- -------------------------------------------------------------------------
  -- Notifications and preferences
  -- -------------------------------------------------------------------------
  insert into public.notification_preferences (
    user_id, email_enabled, job_updates, offer_updates, marketing_opt_in
  )
  values
    (v_customer, true, true, true, true),
    (v_provider, true, true, true, false),
    (v_callum, true, false, true, true),
    (v_pending, true, true, true, false),
    (v_trades, true, true, true, true),
    (v_cleaner, true, true, true, false),
    (v_admin, true, true, true, false)
  on conflict (user_id) do update set
    email_enabled = excluded.email_enabled,
    job_updates = excluded.job_updates,
    offer_updates = excluded.offer_updates,
    marketing_opt_in = excluded.marketing_opt_in,
    updated_at = now();

  insert into public.notifications (
    id, user_id, type, title, body, data, read_at, created_at
  )
  values
    (
      'a0000000-0000-4000-8000-000000000001', v_customer,
      'offer.received', 'New offer for your job',
      'Petra Provider sent an offer for "Repair a wobbly dining chair".',
      jsonb_build_object('job_id', v_job_open),
      null, now() - interval '2 hours'
    ),
    (
      'a0000000-0000-4000-8000-000000000002', v_customer,
      'offer.received', 'New offer for your job',
      'Petra Provider sent an offer for "Sand and varnish a coffee table".',
      jsonb_build_object('job_id', v_job_table),
      null, now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000003', v_customer,
      'job.completed', 'Job marked complete',
      'Your job "Reupholster a dining stool" has been marked complete. You can now leave a review.',
      jsonb_build_object('job_id', v_job_stool),
      now() - interval '2 days', now() - interval '3 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000004', v_customer,
      'job.removed', 'Job removed by an administrator',
      'Your job "Remove a broken armchair" was removed. Reason: Duplicate of another job.',
      jsonb_build_object('job_id', v_job_armchair),
      null, now() - interval '7 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000005', v_customer,
      'community.post.hidden', 'Your community post was hidden',
      'A moderator hid your post "Cheap removal company wanted" because it is an advert rather than a local question.',
      jsonb_build_object('post_id', v_post_removal),
      null, now() - interval '6 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000006', v_customer,
      'offer.received', 'New offer for your job',
      'Cal Cleaner sent an offer for "Tidy the back garden before winter".',
      jsonb_build_object('job_id', v_job_garden),
      now() - interval '20 hours', now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000010', v_provider,
      'job.new', 'New job in your area',
      'A new job matching your services is available: "Hang two shelves and a coat rail".',
      jsonb_build_object('job_id', v_job_shelves),
      null, now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000011', v_provider,
      'job.new', 'New job in your area',
      'A new job matching your services is available: "Replace a sofa cushion cover".',
      jsonb_build_object('job_id', v_job_cushion),
      now() - interval '7 days', now() - interval '8 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000012', v_provider,
      'offer.accepted', 'Your offer was accepted',
      'Nina Customer accepted your offer for "Reupholster a dining stool". The contact details are now available on the job.',
      jsonb_build_object('job_id', v_job_stool),
      now() - interval '3 days', now() - interval '3 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000013', v_provider,
      'offer.rejected', 'Your offer was not accepted',
      'Your offer for "Build a flat-pack wardrobe" was not accepted this time.',
      jsonb_build_object('job_id', v_job_wardrobe),
      null, now() - interval '2 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000014', v_provider,
      'job.cancelled', 'Job cancelled',
      'The customer cancelled "Repair a kitchen cabinet door".',
      jsonb_build_object('job_id', v_job_cabinet),
      now() - interval '4 days', now() - interval '4 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000015', v_provider,
      'job.completed', 'Job marked complete',
      'The customer marked "Reupholster a dining stool" complete. You can now leave a review.',
      jsonb_build_object('job_id', v_job_stool),
      null, now() - interval '2 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000016', v_provider,
      'offer.accepted', 'Your offer was accepted',
      'Callum Customer accepted your offer for "Fit a floating shelf in the living room". The contact details are now available on the job.',
      jsonb_build_object('job_id', v_job_shelf),
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000017', v_provider,
      'provider.approved', 'Provider application approved',
      'Your provider profile has been approved. You can now receive relevant job opportunities.',
      '{}'::jsonb, now() - interval '44 days', now() - interval '44 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000018', v_provider,
      'job.new', 'New job in your area',
      'A new job matching your services is available: "Fix a dripping kitchen tap".',
      jsonb_build_object('job_id', v_job_tap),
      null, now() - interval '5 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000020', v_callum,
      'offer.received', 'New offer for your job',
      'Cal Cleaner sent an offer for "Declutter a spare bedroom".',
      jsonb_build_object('job_id', v_job_bedroom),
      null, now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000021', v_callum,
      'job.completed', 'Job marked complete',
      'Your job "Fit a floating shelf in the living room" has been marked complete. You can now leave a review.',
      jsonb_build_object('job_id', v_job_shelf),
      now() - interval '2 days', now() - interval '2 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000022', v_callum,
      'offer.received', 'New offer for your job',
      'Tia Trades sent an offer for "Assemble a two-door bookcase".',
      jsonb_build_object('job_id', v_job_bookcase),
      null, now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000030', v_pending,
      'provider.more_info_requested', 'We need a little more information',
      'Please add a photo of your insurance certificate so we can finish reviewing your provider application.',
      '{}'::jsonb, null, now() - interval '2 days'
    ),
    (
      'a0000000-0000-4000-8000-000000000040', v_admin,
      'job.new', 'New job posted',
      'Nina Customer posted "Repair a wobbly dining chair".',
      jsonb_build_object('job_id', v_job_open),
      null, now() - interval '4 hours'
    ),
    (
      'a0000000-0000-4000-8000-000000000041', v_admin,
      'job.removed', 'Job reported for review',
      'A job has been reported and is waiting in the reports queue.',
      jsonb_build_object('job_id', v_job_cabinet),
      null, now() - interval '1 day'
    ),
    (
      'a0000000-0000-4000-8000-000000000042', v_admin,
      'job.new', 'New job posted',
      'Callum Customer posted "Assemble a two-door bookcase".',
      jsonb_build_object('job_id', v_job_bookcase),
      null, now() - interval '1 day'
    )
  on conflict (id) do update set
    user_id = excluded.user_id,
    type = excluded.type,
    title = excluded.title,
    body = excluded.body,
    data = excluded.data,
    read_at = excluded.read_at,
    created_at = excluded.created_at;

  insert into public.notification_deliveries (
    id, user_id, notification_id, to_email, template, payload, channel,
    status, attempt_count, provider_message_id, error, delivery_status,
    delivered_at, bounced_at, complained_at, opened_at, clicked_at,
    last_event_at, created_at, updated_at, sent_at
  )
  values
    (
      'b5000000-0000-4000-8000-000000000001', v_customer,
      'a0000000-0000-4000-8000-000000000001'::uuid, 'customer@example.com',
      'offer.created',
      jsonb_build_object('job_title', 'Repair a wobbly dining chair', 'job_id', v_job_open),
      'email', 'sent', 1, 'demo_msg_001', null, 'delivered',
      now() - interval '23 hours', null, null,
      now() - interval '22 hours', now() - interval '21 hours',
      now() - interval '21 hours', now() - interval '1 day',
      now() - interval '1 day', now() - interval '1 day'
    ),
    (
      'b5000000-0000-4000-8000-000000000002', v_provider,
      'a0000000-0000-4000-8000-000000000010'::uuid, 'provider@example.com',
      'job.created',
      jsonb_build_object('job_title', 'Hang two shelves and a coat rail', 'job_id', v_job_shelves),
      'email', 'sent', 1, 'demo_msg_002', null, 'delivered',
      now() - interval '23 hours', null, null,
      now() - interval '20 hours', null, now() - interval '20 hours',
      now() - interval '1 day', now() - interval '1 day', now() - interval '1 day'
    ),
    (
      'b5000000-0000-4000-8000-000000000003', v_customer,
      'a0000000-0000-4000-8000-000000000002'::uuid, 'customer@example.com',
      'offer.created',
      jsonb_build_object('job_title', 'Sand and varnish a coffee table', 'job_id', v_job_table),
      'email', 'queued', 0, null, null, null,
      null, null, null, null, null, null,
      now() - interval '1 day', now() - interval '1 day', null
    ),
    (
      'b5000000-0000-4000-8000-000000000004', v_provider,
      'a0000000-0000-4000-8000-000000000012'::uuid, 'provider@example.com',
      'offer.accepted',
      jsonb_build_object('job_title', 'Reupholster a dining stool', 'job_id', v_job_stool),
      'email', 'failed', 2, null,
      'Resend API key is not configured.', 'failed',
      null, null, null, null, null, null,
      now() - interval '3 days', now() - interval '3 days', null
    ),
    (
      'b5000000-0000-4000-8000-000000000005', v_customer,
      null, 'customer@example.com', 'marketing.campaign',
      jsonb_build_object('campaign_subject', 'A calmer way to find local help'),
      'email', 'sent', 1, 'demo_msg_005', null, 'bounced',
      null, now() - interval '10 days', null, null, null,
      now() - interval '10 days', now() - interval '10 days',
      now() - interval '10 days', now() - interval '10 days'
    ),
    (
      'b5000000-0000-4000-8000-000000000006', v_pending,
      'a0000000-0000-4000-8000-000000000030'::uuid, 'pending@example.com',
      'provider.more_info_requested',
      jsonb_build_object('note', 'Please add a photo of your insurance certificate.'),
      'email', 'sent', 1, 'demo_msg_006', null, 'delivered',
      now() - interval '2 days', null, null,
      now() - interval '2 days', null, now() - interval '2 days',
      now() - interval '2 days', now() - interval '2 days',
      now() - interval '2 days'
    ),
    (
      'b5000000-0000-4000-8000-000000000007', v_customer,
      null, 'customer@example.com', 'auth.welcome',
      jsonb_build_object('full_name', 'Nina Customer'),
      'email', 'sent', 1, 'demo_msg_007', null, 'delivered',
      now() - interval '46 days', null, null,
      now() - interval '46 days', null, now() - interval '46 days',
      now() - interval '46 days', now() - interval '46 days',
      now() - interval '46 days'
    )
  on conflict (id) do update set
    user_id = excluded.user_id,
    notification_id = excluded.notification_id,
    to_email = excluded.to_email,
    template = excluded.template,
    payload = excluded.payload,
    channel = excluded.channel,
    status = excluded.status,
    attempt_count = excluded.attempt_count,
    provider_message_id = excluded.provider_message_id,
    error = excluded.error,
    delivery_status = excluded.delivery_status,
    delivered_at = excluded.delivered_at,
    bounced_at = excluded.bounced_at,
    complained_at = excluded.complained_at,
    opened_at = excluded.opened_at,
    clicked_at = excluded.clicked_at,
    last_event_at = excluded.last_event_at,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at,
    sent_at = excluded.sent_at;

  insert into public.export_downloads (
    id, actor_id, export_type, row_count, created_at
  )
  values
    ('b6000000-0000-4000-8000-000000000001', v_admin, 'jobs', 15, now() - interval '2 days'),
    ('b6000000-0000-4000-8000-000000000002', v_admin, 'providers', 4, now() - interval '5 days')
  on conflict (id) do update set
    actor_id = excluded.actor_id,
    export_type = excluded.export_type,
    row_count = excluded.row_count,
    created_at = excluded.created_at;

  -- -------------------------------------------------------------------------
  -- Analytics
  -- -------------------------------------------------------------------------
  -- The admin analytics page only reads events when first-party analytics is
  -- enabled. Turn it on for the demo, then write a month of recent activity.
  insert into public.site_settings (key, value)
  values ('analytics_provider', 'first-party')
  on conflict (key) do update set value = excluded.value;

  for i in 1..140 loop
    v_id := ('f0000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.analytics_events (id, event, path, props, created_at)
    values (
      v_id,
      'page_view',
      (array['/', '/search', '/community', '/post-job', '/jobs', '/providers'])[1 + (i % 6)],
      jsonb_build_object(
        'demo', true,
        'source', (array['direct', 'search', 'community'])[1 + (i % 3)]
      ),
      now() - (random() * interval '30 days')
    )
    on conflict (id) do update set
      event = excluded.event,
      path = excluded.path,
      props = excluded.props,
      created_at = excluded.created_at;
  end loop;

  for i in 141..210 loop
    v_id := ('f0000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.analytics_events (id, event, path, props, created_at)
    values (
      v_id,
      'search',
      '/search',
      jsonb_build_object(
        'demo', true,
        'service', (array[
          'Furniture repair and refurbishment',
          'Woodwork and joinery',
          'Small home fixes',
          'Decluttering and organising',
          'Garden tidy-ups'
        ])[1 + (i % 5)],
        'district', (array['G11', 'G12', 'G3', 'G20'])[1 + (i % 4)]
      ),
      now() - (random() * interval '30 days')
    )
    on conflict (id) do update set
      event = excluded.event,
      path = excluded.path,
      props = excluded.props,
      created_at = excluded.created_at;
  end loop;

  for i in 211..235 loop
    v_id := ('f0000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.analytics_events (id, event, path, props, created_at)
    values (
      v_id,
      'job_posted',
      '/post-job',
      jsonb_build_object(
        'demo', true,
        'service', (array[
          'Furniture repair and refurbishment',
          'Woodwork and joinery',
          'Small home fixes',
          'Flat-pack assembly',
          'Clothing alterations and repair'
        ])[1 + (i % 5)],
        'district', (array['G11', 'G12', 'G3'])[1 + (i % 3)]
      ),
      now() - (random() * interval '30 days')
    )
    on conflict (id) do update set
      event = excluded.event,
      path = excluded.path,
      props = excluded.props,
      created_at = excluded.created_at;
  end loop;

  for i in 236..245 loop
    v_id := ('f0000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.analytics_events (id, event, path, props, created_at)
    values (
      v_id,
      'provider_applied',
      '/register/provider',
      jsonb_build_object(
        'demo', true,
        'service', (array[
          'Furniture repair and refurbishment',
          'Woodwork and joinery',
          'Small home fixes',
          'Gardening and outdoor help'
        ])[1 + (i % 4)]
      ),
      now() - (random() * interval '30 days')
    )
    on conflict (id) do update set
      event = excluded.event,
      path = excluded.path,
      props = excluded.props,
      created_at = excluded.created_at;
  end loop;
end
$demo$;
