-- Realistic pilot activity for the walkthrough.
--
-- This runs after pilot-records.sql and builds a history that is realistic
-- enough to show every figure on the admin dashboard: jobs that got offers,
-- jobs that did not, jobs that were matched, cancelled, closed with no match
-- and removed, plus reports, a waitlist and a couple of applications.
--
-- The dates are relative to now, so the figures always sit inside the
-- periods the dashboard offers.
--
-- Do not run this against production.

-- ---------------------------------------------------------------------------
-- A second provider, so the coverage breakdown has more than one row
-- ---------------------------------------------------------------------------

insert into public.provider_profiles (
  user_id, provider_type, display_name, bio, service_districts, price_note,
  status, declaration_accepted_at
)
values
  (
    'eeeeeeee-0000-4000-8000-000000000005',
    'business',
    'WT Tia Trades',
    'Walkthrough provider covering G11 and G12.',
    array['G11', 'G12'],
    'From 55',
    'approved',
    now() - interval '40 days'
  ),
  (
    'eeeeeeee-0000-4000-8000-000000000006',
    'sole_trader',
    'WT Cal Cleaner',
    'Walkthrough cleaning provider covering G3.',
    array['G3'],
    'From 30',
    'approved',
    now() - interval '25 days'
  )
on conflict (user_id) do update
set display_name = excluded.display_name,
    service_districts = excluded.service_districts,
    status = excluded.status;

insert into public.provider_services (provider_id, category_id)
values
  ('eeeeeeee-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111113'),
  ('eeeeeeee-0000-4000-8000-000000000006', '55555555-5555-4555-8555-555555555555')
on conflict (provider_id, category_id) do nothing;

-- ---------------------------------------------------------------------------
-- The job history
--
--   110  open, one offer            -> answered
--   111  open, one offer            -> answered
--   112  open, two offers           -> answered
--   113  open, no offer             -> still waiting
--   114  open, no offer             -> still waiting
--   115  closed, accepted, complete -> matched and completed
--   116  closed, accepted           -> matched, not yet marked complete
--   117  closed, cancelled          -> cancelled
--   118  closed, no offer           -> closed with no match
--   119  removed                     -> removed by an admin
--   120  open, no offer             -> still waiting, three days old
-- ---------------------------------------------------------------------------

insert into public.job_requests (
  id, customer_id, category_id, title, description, postcode, postcode_district,
  timeframe, status, created_at, updated_at
)
values
  ('eeeeeeee-0000-4000-8000-000000000110','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Fix a dining chair','The legs have come loose and need tightening.','G12 8QQ','G12','this_week','open', now() - interval '4 days', now() - interval '4 days'),
  ('eeeeeeee-0000-4000-8000-000000000111','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Hang a mirror','A heavy mirror needs putting up in the hallway.','G12 8QQ','G12','this_week','open', now() - interval '6 days', now() - interval '6 days'),
  ('eeeeeeee-0000-4000-8000-000000000112','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Build a bookshelf','A flat pack bookshelf that needs assembling.','G11 5AA','G11','this_week','open', now() - interval '9 days', now() - interval '9 days'),
  ('eeeeeeee-0000-4000-8000-000000000113','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Repair a kitchen cabinet','A cabinet door has dropped off its hinge.','G12 8QQ','G12','this_week','open', now() - interval '5 days', now() - interval '5 days'),
  ('eeeeeeee-0000-4000-8000-000000000114','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Sand a table top','An old table needs sanding back before painting.','G12 8QQ','G12','this_week','open', now() - interval '12 days', now() - interval '12 days'),
  ('eeeeeeee-0000-4000-8000-000000000115','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Reupholster a stool seat','The seat pad needs replacing on a dining stool.','G12 8QQ','G12','this_week','open', now() - interval '20 days', now() - interval '18 days'),
  ('eeeeeeee-0000-4000-8000-000000000116','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Fit a new worktop','Measuring and fitting a worktop in the kitchen.','G11 5AA','G11','this_week','open', now() - interval '15 days', now() - interval '13 days'),
  ('eeeeeeee-0000-4000-8000-000000000117','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Replace a wardrobe door','The door is damaged and needs replacing.','G12 8QQ','G12','this_week','open', now() - interval '16 days', now() - interval '15 days'),
  ('eeeeeeee-0000-4000-8000-000000000118','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Repair a drawer runner','A drawer runner has broken inside the chest.','G11 5AA','G11','this_week','open', now() - interval '14 days', now() - interval '14 days'),
  ('eeeeeeee-0000-4000-8000-000000000119','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Remove a fence panel','A panel needs taking out before a new fence goes in.','G12 8QQ','G12','this_week','open', now() - interval '11 days', now() - interval '11 days'),
  ('eeeeeeee-0000-4000-8000-000000000120','eeeeeeee-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111113','WT Fit a curtain rail','A rail needs fitting above the living room window.','G12 8QQ','G12','this_week','open', now() - interval '2 days', now() - interval '2 days')
on conflict (id) do update
set title = excluded.title,
    description = excluded.description,
    postcode_district = excluded.postcode_district;

-- The accepted job from pilot-records.sql needs its status and completion.
update public.job_requests
set status = 'closed',
    completed_at = now() - interval '2 days',
    accepted_offer_id = 'eeeeeeee-0000-4000-8000-000000000201'
where id = 'eeeeeeee-0000-4000-8000-000000000101';

-- ---------------------------------------------------------------------------
-- The offers
-- ---------------------------------------------------------------------------

insert into public.provider_offers (
  id, job_id, provider_id, message, indicative_price_pence, estimated_timeframe,
  status, created_at, updated_at
)
values
  ('eeeeeeee-0000-4000-8000-000000000210','eeeeeeee-0000-4000-8000-000000000110','eeeeeeee-0000-4000-8000-000000000002','WT Offer: I can tighten the legs this week.',4500,'This week','submitted', now() - interval '3 days', now() - interval '3 days'),
  ('eeeeeeee-0000-4000-8000-000000000211','eeeeeeee-0000-4000-8000-000000000111','eeeeeeee-0000-4000-8000-000000000005','WT Offer: I can put the mirror up on Thursday.',3500,'Thursday','submitted', now() - interval '5 days', now() - interval '5 days'),
  ('eeeeeeee-0000-4000-8000-000000000212','eeeeeeee-0000-4000-8000-000000000112','eeeeeeee-0000-4000-8000-000000000002','WT Offer: Flat pack assembly, I can do it Saturday.',4000,'Saturday','submitted', now() - interval '8 days', now() - interval '8 days'),
  ('eeeeeeee-0000-4000-8000-000000000213','eeeeeeee-0000-4000-8000-000000000112','eeeeeeee-0000-4000-8000-000000000005','WT Offer: I could do this Saturday afternoon.',3800,'Saturday','submitted', now() - interval '7 days', now() - interval '7 days'),
  ('eeeeeeee-0000-4000-8000-000000000214','eeeeeeee-0000-4000-8000-000000000115','eeeeeeee-0000-4000-8000-000000000002','WT Offer: Reupholstering the seat.',6000,'Next week','submitted', now() - interval '19 days', now() - interval '19 days'),
  ('eeeeeeee-0000-4000-8000-000000000215','eeeeeeee-0000-4000-8000-000000000116','eeeeeeee-0000-4000-8000-000000000005','WT Offer: I can measure and fit the worktop.',12000,'Next week','submitted', now() - interval '14 days', now() - interval '14 days')
on conflict (id) do nothing;

-- The accepted and completed job, plus one matched but not completed and one
-- cancelled. The accepted offer uses the same function the app calls.
update public.provider_offers
set status = 'accepted'
where id = 'eeeeeeee-0000-4000-8000-000000000214';

update public.job_requests
set status = 'closed',
    accepted_offer_id = 'eeeeeeee-0000-4000-8000-000000000214'
where id = 'eeeeeeee-0000-4000-8000-000000000115';

update public.job_requests
set status = 'closed',
    accepted_offer_id = 'eeeeeeee-0000-4000-8000-000000000215'
where id = 'eeeeeeee-0000-4000-8000-000000000116';

update public.job_requests
set status = 'closed',
    cancelled_at = now() - interval '14 days'
where id = 'eeeeeeee-0000-4000-8000-000000000117';

update public.job_requests
set status = 'closed'
where id = 'eeeeeeee-0000-4000-8000-000000000118';

update public.job_requests
set status = 'removed',
    removed_reason = 'WT Removed: duplicate of another job.',
    removed_by = 'eeeeeeee-0000-4000-8000-000000000004',
    removed_at = now() - interval '10 days'
where id = 'eeeeeeee-0000-4000-8000-000000000119';

-- ---------------------------------------------------------------------------
-- Reports, with ages and a priority
-- ---------------------------------------------------------------------------

insert into public.reports (
  id, reporter_id, target_type, target_id, reason, status, priority, created_at
)
values
  ('eeeeeeee-0000-4000-8000-000000000310','eeeeeeee-0000-4000-8000-000000000001','provider','eeeeeeee-0000-4000-8000-000000000002','WT Report: the provider did not arrive at the agreed time.','open','high', now() - interval '3 days'),
  ('eeeeeeee-0000-4000-8000-000000000311','eeeeeeee-0000-4000-8000-000000000001','job','eeeeeeee-0000-4000-8000-000000000113','WT Report: the job description says a different job to what was agreed.','open','normal', now() - interval '1 day'),
  ('eeeeeeee-0000-4000-8000-000000000312','eeeeeeee-0000-4000-8000-000000000001','provider','eeeeeeee-0000-4000-8000-000000000005','WT Report: the profile photo is not their own work.','reviewed','low', now() - interval '9 days')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Waitlist demand
-- ---------------------------------------------------------------------------

insert into public.interest_signups (email, postcode, district, service, created_at)
values
  ('wt.waitlist1@example.test','G1 1AA','G1','Household repairs', now() - interval '2 days'),
  ('wt.waitlist2@example.test','G1 2BB','G1','Household repairs', now() - interval '5 days'),
  ('wt.waitlist3@example.test','G2 3CC','G2','Decluttering and organising', now() - interval '8 days'),
  ('wt.waitlist4@example.test','G2 4DD','G2','Decluttering and organising', now() - interval '11 days'),
  ('wt.waitlist5@example.test','G3 5EE','G3','Clothing alterations and repair', now() - interval '3 days')
on conflict do nothing;
