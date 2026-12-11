-- Reviews and community posts.
--
-- The customer posts a job, the matching provider offers, the customer
-- accepts, and the job is marked complete. Only then can the two sides
-- review each other.

-- The customer posts a job.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

insert into public.job_requests (
  id, customer_id, category_id, title, description, postcode, postcode_district, timeframe
)
values (
  'bbbbbbbb-0000-4000-8000-000000000060',
  'aaaaaaaa-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111113',
  'Repair a squeaky chair for the review test',
  'The legs on a wooden dining chair have come loose and need tightening.',
  'G12 7AA',
  'G12',
  'this_week'
);

reset role;
reset request.jwt.claim.sub;

-- The matching approved provider sends an offer.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000007';

insert into public.provider_offers (
  id, job_id, provider_id, message, indicative_price_pence, estimated_timeframe
)
values (
  'cccccccc-0000-4000-8000-000000000060',
  'bbbbbbbb-0000-4000-8000-000000000060',
  'aaaaaaaa-0000-4000-8000-000000000007',
  'I can tighten the legs and check the joints this week.',
  4500,
  'This week'
);

reset role;
reset request.jwt.claim.sub;

-- The customer accepts the offer, which closes the job.
select public.accept_offer('cccccccc-0000-4000-8000-000000000060');

-- A review is refused while the job is only closed, not completed.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

do $$
begin
  begin
    insert into public.reviews (
      job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment
    )
    values (
      'bbbbbbbb-0000-4000-8000-000000000060',
      'aaaaaaaa-0000-4000-8000-000000000001',
      'aaaaaaaa-0000-4000-8000-000000000007',
      'customer',
      5,
      'Early attempt before the job was marked complete.'
    );

    raise exception 'FAIL: a review was accepted before the job was completed';
  exception
    when others then
      if sqlerrm not like 'new row violates row-level security policy%' then
        raise;
      end if;
  end;
end;
$$;

-- The customer marks the job complete.
update public.job_requests
set completed_at = now()
where id = 'bbbbbbbb-0000-4000-8000-000000000060';

reset role;
reset request.jwt.claim.sub;

-- The customer can now review the provider.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

insert into public.reviews (
  job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment
)
values (
  'bbbbbbbb-0000-4000-8000-000000000060',
  'aaaaaaaa-0000-4000-8000-000000000001',
  'aaaaaaaa-0000-4000-8000-000000000007',
  'customer',
  5,
  'Arrived on time and fixed the chair properly.'
);

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.reviews;
  if v_count <> 1 then
    raise exception 'FAIL: the customer could not review the provider';
  end if;
end;
$$;

-- The provider can review the customer for the same job.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000007';

insert into public.reviews (
  job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment
)
values (
  'bbbbbbbb-0000-4000-8000-000000000060',
  'aaaaaaaa-0000-4000-8000-000000000007',
  'aaaaaaaa-0000-4000-8000-000000000001',
  'provider',
  4,
  'Clear job description and quick replies.'
);

reset role;
reset request.jwt.claim.sub;

-- A provider who was not part of the job cannot review anybody.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';

do $$
begin
  begin
    insert into public.reviews (
      job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment
    )
    values (
      'bbbbbbbb-0000-4000-8000-000000000060',
      'aaaaaaaa-0000-4000-8000-000000000003',
      'aaaaaaaa-0000-4000-8000-000000000007',
      'provider',
      1,
      'A review from somebody who was not on the job.'
    );

    raise exception 'FAIL: an outsider was allowed to review the job';
  exception
    when others then
      if sqlerrm not like 'new row violates row-level security policy%' then
        raise;
      end if;
  end;
end;
$$;

reset role;
reset request.jwt.claim.sub;

-- One review per reviewer per job.
do $$
begin
  begin
    insert into public.reviews (
      job_id, reviewer_id, reviewee_id, reviewer_role, rating, comment
    )
    values (
      'bbbbbbbb-0000-4000-8000-000000000060',
      'aaaaaaaa-0000-4000-8000-000000000001',
      'aaaaaaaa-0000-4000-8000-000000000007',
      'customer',
      3,
      'A second review for the same job by the same person.'
    );

    raise exception 'FAIL: a second review was accepted for the same job';
  exception
    when others then
      if sqlerrm not like 'duplicate key value violates unique constraint%' then
        raise;
      end if;
  end;
end;
$$;

-- Reviews are public, so any signed-in user can read them.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.reviews;
  if v_count <> 2 then
    raise exception 'FAIL: reviews are not readable by other members';
  end if;
end;
$$;

reset role;
reset request.jwt.claim.sub;

-- Community posts: the author writes one and everyone can read it.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

insert into public.community_posts (
  id, author_id, title, body, kind, postcode_district
)
values (
  'dddddddd-0000-4000-8000-000000000060',
  'aaaaaaaa-0000-4000-8000-000000000001',
  'Is it worth repairing a ten year old boiler?',
  'The boiler keeps cutting out. Looking for advice before I call someone.',
  'question',
  'G12'
);

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.community_posts where is_hidden = false;
  if v_count <> 1 then
    raise exception 'FAIL: the community post is not visible';
  end if;
end;
$$;

-- A post cannot be written in somebody else's name.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';

do $$
begin
  begin
    insert into public.community_posts (
      id, author_id, title, body, kind, postcode_district
    )
    values (
      'dddddddd-0000-4000-8000-000000000061',
      'aaaaaaaa-0000-4000-8000-000000000001',
      'A post written under another member name',
      'This should never be accepted by the row level security rules.',
      'question',
      'G12'
    );

    raise exception 'FAIL: a member was allowed to post as somebody else';
  exception
    when others then
      if sqlerrm not like 'new row violates row-level security policy%' then
        raise;
      end if;
  end;
end;
$$;

-- The admin hides the post. It disappears from the public feed.
reset role;
reset request.jwt.claim.sub;

update public.community_posts
set is_hidden = true
where id = 'dddddddd-0000-4000-8000-000000000060';

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.community_posts where is_hidden = false;
  if v_count <> 0 then
    raise exception 'FAIL: a hidden community post is still visible';
  end if;
end;
$$;

-- The author still sees their own hidden post.
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.community_posts;
  if v_count <> 1 then
    raise exception 'FAIL: the author cannot see their own hidden post';
  end if;
end;
$$;

reset role;
reset request.jwt.claim.sub;
