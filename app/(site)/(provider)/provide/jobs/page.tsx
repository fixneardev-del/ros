import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Settings2, Wrench } from "lucide-react";
import { requireApprovedProvider } from "@/lib/permissions";
import { getCategories } from "@/lib/data/categories";
import { getMatchingJobs, getProviderServices } from "@/lib/data/jobs";
import { JobCard } from "@/components/mend/job-card";
import { EmptyState } from "@/components/mend/tag";
import { ButtonLink } from "@/components/ui/button";
import { SearchBox } from "@/components/dash/search-box";
import { normaliseQuery } from "@/lib/search";

export const metadata: Metadata = { title: "Matching jobs" };

type SearchParams = Promise<{ q?: string }>;

async function JobsContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const context = await requireApprovedProvider();
  const query = normaliseQuery(params.q);
  const jobs = await getMatchingJobs(context.user.id, query);

  // When there is nothing to offer on, the provider needs to see what ROS is
  // matching against, otherwise the empty state is a dead end.
  const [serviceIds, categories] = await Promise.all([
    getProviderServices(context.user.id),
    getCategories(true),
  ]);
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const serviceNames = serviceIds
    .map((id) => categoryNames.get(id))
    .filter((name): name is string => Boolean(name));
  const areas = context.providerProfile.service_districts;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Provider jobs</p>
          <h1 className="mt-2">Jobs that fit your services</h1>
          <p className="mt-3 text-sm text-muted">
            Open jobs in your pilot areas and services. Jobs you have already
            offered on are not shown here.
          </p>
        </div>
        <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
          <ButtonLink href="/provide/offers" variant="secondary">
            My offers
          </ButtonLink>
          <SearchBox
            action="/provide/jobs"
            query={query}
            label="Search matching jobs by title, service or postcode"
            placeholder="Title, service or postcode"
            resultCount={jobs.length}
            noun="job"
          />
        </div>
      </div>

      {jobs.length > 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              action={
                <Link
                  href={`/jobs/${job.id}`}
                  className="inline-flex min-h-10 items-center rounded-control bg-primary px-4 text-sm font-bold text-primary-fg hover:bg-primary-hover"
                >
                  View and offer
                </Link>
              }
            />
          ))}
        </div>
      ) : query ? (
        <div className="mt-6 rounded-surface border border-line bg-surface p-5">
          <EmptyState
            title="No jobs match your search"
            description={`Nothing in your matching jobs matches “${query}”. Try a different word, or clear the search.`}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="rounded-surface border border-line bg-surface p-5">
            <EmptyState
              title="No matching jobs right now"
              description="We will show open jobs here when they match your services and pilot areas. Check back soon."
            />
          </div>

          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="font-bold">What ROS is matching you on</p>
            <p className="mt-1 text-sm text-muted">
              A job has to be in one of your areas and in one of your services.
              This is what you are matched against right now.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Wrench className="size-4 text-primary" aria-hidden />
                  Services
                </p>
                {serviceNames.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {serviceNames.map((name) => (
                      <span
                        key={name}
                        className="rounded-full border border-line-strong bg-surface px-3 py-1 text-sm font-bold"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    No services selected yet. Without a service, no job can
                    match you.
                  </p>
                )}
              </div>

              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <MapPin className="size-4 text-primary" aria-hidden />
                  Areas covered
                </p>
                {areas.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {areas.map((area) => (
                      <span
                        key={area}
                        className="rounded-full border border-line-strong bg-surface px-3 py-1 text-sm font-bold"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    No areas selected yet. Without an area, no job can match
                    you.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="/provide#profile">
                <Settings2 className="size-4" aria-hidden />
                Update profile settings
              </ButtonLink>
              <ButtonLink href="/post-job" variant="secondary">
                Post a job myself
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProviderJobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="dash-page">
      <Suspense
        fallback={
          <div className="space-y-4" aria-hidden>
            <div className="h-12 w-72 rounded bg-slate-100" />
            <div className="h-40 rounded-surface bg-slate-100" />
            <div className="h-40 rounded-surface bg-slate-100" />
          </div>
        }
      >
        <JobsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
