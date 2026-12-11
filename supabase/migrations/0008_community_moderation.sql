-- Community moderation.
--
-- The community page needs more than hiding a post: a moderator pins the
-- useful ones, removes the ones that break the guidelines, and reads the
-- posts people have reported.

-- A pinned post stays at the top of the community feed.
alter table public.community_posts
  add column if not exists is_pinned boolean not null default false;

-- The district a post was made from, so demand can be broken down by area.
alter table public.community_posts
  add column if not exists district text;

-- Fill it in for the posts that already exist, using the postcode district
-- they were given.
update public.community_posts
set district = upper(postcode_district)
where district is null and postcode_district is not null and postcode_district <> '';

create index if not exists community_posts_feed_idx
  on public.community_posts(is_hidden, is_pinned desc, created_at desc);

-- A community post can be reported like anything else on the site.
alter table public.reports
  drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('provider', 'job', 'community_post'));

-- The moderation log records who did what to a community post.
create table if not exists public.community_moderation (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('hidden', 'shown', 'pinned', 'unpinned', 'deleted')),
  reason text null,
  created_at timestamptz not null default now()
);

create index if not exists community_moderation_post_idx
  on public.community_moderation(post_id, created_at desc);

alter table public.community_moderation enable row level security;

drop policy if exists "community_moderation_select_admin" on public.community_moderation;
create policy "community_moderation_select_admin"
on public.community_moderation for select
using (public.is_admin());

drop policy if exists "community_moderation_insert_admin" on public.community_moderation;
create policy "community_moderation_insert_admin"
on public.community_moderation for insert
with check (public.is_admin());

grant all on table public.community_moderation to anon, authenticated, service_role;
