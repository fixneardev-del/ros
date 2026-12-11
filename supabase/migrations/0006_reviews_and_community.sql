-- Reviews: one review per participant per completed job.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.job_requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_role text not null check (reviewer_role in ('customer', 'provider')),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) between 5 and 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_reviewer_per_job unique (job_id, reviewer_id),
  constraint reviews_not_self check (reviewer_id <> reviewee_id)
);

create index if not exists reviews_job_id_idx on public.reviews(job_id);
create index if not exists reviews_reviewee_id_idx on public.reviews(reviewee_id, created_at desc);
create index if not exists reviews_reviewer_id_idx on public.reviews(reviewer_id, created_at desc);

alter table public.reviews enable row level security;

-- Anyone can read reviews (public profiles/marketplace transparency).
drop policy if exists "reviews_select_public" on public.reviews;
create policy "reviews_select_public"
on public.reviews for select
using (true);

-- Customer can review the accepted provider for their completed job.
drop policy if exists "reviews_insert_customer" on public.reviews;
create policy "reviews_insert_customer"
on public.reviews for insert
with check (
  reviewer_role = 'customer'
  and reviewer_id = auth.uid()
  and exists (
    select 1
    from public.job_requests jr
    join public.provider_offers po on po.id = jr.accepted_offer_id
    where jr.id = reviews.job_id
      and jr.customer_id = auth.uid()
      and jr.status = 'closed'
      and jr.completed_at is not null
      and po.provider_id = reviews.reviewee_id
      and po.status = 'accepted'
  )
);

-- Provider can review the customer for an accepted completed job.
drop policy if exists "reviews_insert_provider" on public.reviews;
create policy "reviews_insert_provider"
on public.reviews for insert
with check (
  reviewer_role = 'provider'
  and reviewer_id = auth.uid()
  and exists (
    select 1
    from public.job_requests jr
    join public.provider_offers po on po.id = jr.accepted_offer_id
    where jr.id = reviews.job_id
      and jr.status = 'closed'
      and jr.completed_at is not null
      and jr.customer_id = reviews.reviewee_id
      and po.provider_id = auth.uid()
      and po.status = 'accepted'
  )
);

-- Reviewer can edit their own review (minor correction).
drop policy if exists "reviews_update_own" on public.reviews;
create policy "reviews_update_own"
on public.reviews for update
using (reviewer_id = auth.uid())
with check (reviewer_id = auth.uid());

-- Reviewer can remove their own review. An admin can remove any review.
drop policy if exists "reviews_delete_own" on public.reviews;
create policy "reviews_delete_own"
on public.reviews for delete
using (reviewer_id = auth.uid() or public.is_admin());

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

-- Community posts (MVP): local questions/tips/experience sharing.
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 5 and 140),
  body text not null check (char_length(trim(body)) between 10 and 4000),
  kind text not null default 'question' check (kind in ('question', 'tip', 'experience')),
  postcode_district text null,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists community_posts_created_at_idx on public.community_posts(created_at desc);
create index if not exists community_posts_author_id_idx on public.community_posts(author_id, created_at desc);

alter table public.community_posts enable row level security;

drop policy if exists "community_posts_select_visible" on public.community_posts;
create policy "community_posts_select_visible"
on public.community_posts for select
using (is_hidden = false or author_id = auth.uid() or public.is_admin());

drop policy if exists "community_posts_insert_own" on public.community_posts;
create policy "community_posts_insert_own"
on public.community_posts for insert
with check (author_id = auth.uid());

drop policy if exists "community_posts_update_own" on public.community_posts;
create policy "community_posts_update_own"
on public.community_posts for update
using (author_id = auth.uid() or public.is_admin())
with check (author_id = auth.uid() or public.is_admin());

drop policy if exists "community_posts_delete_own" on public.community_posts;
create policy "community_posts_delete_own"
on public.community_posts for delete
using (author_id = auth.uid() or public.is_admin());

drop trigger if exists community_posts_set_updated_at on public.community_posts;
create trigger community_posts_set_updated_at
before update on public.community_posts
for each row execute function public.set_updated_at();

-- The one-off grant in 0001 only covers the tables that existed at that
-- time, so these two tables need their own grant.
grant all on table public.reviews to anon, authenticated, service_role;
grant all on table public.community_posts to anon, authenticated, service_role;
