import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Briefcase, CheckCircle2, Clock3, MessageSquare, Star } from "lucide-react";
import { requireCustomer } from "@/lib/permissions";
import { getCustomerJobs } from "@/lib/data/jobs";
import {
  getReviewsByReviewer,
  getReviewsForUser,
  getReviewSummaryForUser,
} from "@/lib/data/reviews";
import { JobCard } from "@/components/mend/job-card";
import { EmptyState } from "@/components/mend/tag";
import { ReviewList, ReviewScore } from "@/components/mend/review-list";
import { ButtonLink } from "@/components/ui/button";
import { SearchBox } from "@/components/dash/search-box";
import { DataState } from "@/components/dash/data-state";
import { matchesQuery, normaliseQuery } from "@/lib/search";
import { REVIEWED_PROVIDERS } from "@/lib/provider-approval";

export const metadata: Metadata = { title: "My jobs" };

type SearchParams = Promise<{ q?: string; status?: string }>;

async function JobsContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const context = await requireCustomer("/jobs");
  const query = normaliseQuery(params.q);
  const statusFilter = params.status ?? "";

  const [jobsResult, reviewsResult, summaryResult, myReviewsResult] =
    await Promise.all([
      getCustomerJobs(context.user.id),
      getReviewsForUser(context.user.id),
      getReviewSummaryForUser(context.user.id),
      // The reviews this customer has written. "Have I reviewed this job?"
      // is answered by the author of the review, not by its subject, and
      // asking the wrong question here is what left the prompt on screen
      // after the review had been given.
      getReviewsByReviewer(context.user.id),
    ]);

  const jobs = jobsResult.data;

  // The counters describe every job the customer has, so they are built from
  // the full list before the search/filter narrows what is shown below.
  let visible = jobs;
  if (statusFilter === "open") {
    visible = visible.filter((job) => job.status === "open" || job.status === "receiving_offers");
  } else if (statusFilter === "closed") {
    visible = visible.filter((job) => job.status === "closed");
  } else if (statusFilter === "offers") {
    visible = visible.filter((job) => (job.provider_offers?.[0]?.count ?? 0) > 0);
  }
  if (query) {
    visible = visible.filter((job) =>
      matchesQuery(
        query,
        job.title,
        job.description,
        job.postcode,
        job.postcode_district,
        job.status.replace("_", " "),
        job.service_categories?.name,
      ),
    );
  }

  const openJobs = jobs.filter(
    (job) => job.status === "open" || job.status === "receiving_offers",
  ).length;
  const closedJobs = jobs.filter((job) => job.status === "closed").length;
  const offers = jobs.reduce(
    (total, job) => total + (job.provider_offers?.[0]?.count ?? 0),
    0,
  );
  const completedJobs = jobs.filter((job) => job.completed_at);

  // A job still needs a review from this customer when it is complete and
  // this customer has not written a review for it. If the list of their own
  // reviews could not be read, the answer is unknown rather than "every
  // completed job needs a review", so the prompt is withheld instead of
  // asking for a review they have already given.
  const reviewedJobIds = new Set(
    myReviewsResult.data.map((review) => review.job_id),
  );
  const jobsToReview = myReviewsResult.error
    ? []
    : completedJobs.filter((job) => !reviewedJobIds.has(job.id));

  const jobsWithOffers = jobs.filter(
    (job) =>
      (job.status === "open" || job.status === "receiving_offers") &&
      (job.provider_offers?.[0]?.count ?? 0) > 0,
  );

  const stats = [
    {
      label: "Open jobs",
      value: openJobs,
      Icon: Briefcase,
      tone: "blue" as const,
      href: "/jobs?status=open",
      meta: openJobs === 1 ? "Job still taking offers" : "Jobs still taking offers",
    },
    {
      label: "Offers received",
      value: offers,
      Icon: MessageSquare,
      tone: "orange" as const,
      href: "/jobs?status=offers",
      meta: offers === 1 ? "Offer across your jobs" : "Offers across your jobs",
    },
    {
      label: "Closed jobs",
      value: closedJobs,
      Icon: CheckCircle2,
      tone: "green" as const,
      href: "/jobs?status=closed",
      meta: closedJobs === 1 ? "Job closed or completed" : "Jobs closed or completed",
    },
  ];

  const totalForProgress = Math.max(jobs.length, 1);
  const progress = [
    { label: "Open", value: openJobs, color: "var(--l-blue)" },
    { label: "With offers", value: jobsWithOffers.length, color: "var(--l-orange)" },
    { label: "Closed", value: closedJobs, color: "var(--l-green)" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Customer dashboard</p>
          <h1 className="mt-2">Jobs I&apos;ve posted</h1>
          <p className="mt-2 text-muted">
            Everything about your jobs, in one place. Post a job, review offers, and follow progress.
          </p>
        </div>
        <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
          <ButtonLink href="/post-job">Post a job</ButtonLink>
          <SearchBox
            action="/jobs"
            query={query}
            label="Search your jobs by title, service or postcode"
            placeholder="Title, service or postcode"
            resultCount={visible.length}
            noun="job"
          />
        </div>
      </div>

      <DataState
        error={jobsResult.error}
        title="Your jobs could not be loaded"
        description="This dashboard could not read your jobs, so the counts and lists below are missing. Nothing here has been counted as zero."
        retryHref="/jobs"
      >
        <div className="dash-kpi-grid dash-kpi-grid-3 mt-8">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className={`dash-kpi dash-kpi-${stat.tone}`}
              style={{ textDecoration: "none" }}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-label">{stat.label}</span>
                <span className="dash-kpi-icon">
                  <stat.Icon aria-hidden />
                </span>
              </div>
              <p className="dash-kpi-value">{stat.value}</p>
              <span className="dash-kpi-meta">{stat.meta}</span>
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-surface border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold">Next steps</p>
                <p className="mt-1 text-sm text-muted">Things that need your attention.</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-line-strong px-3 py-1 text-xs font-bold text-muted">
                <Clock3 className="size-3.5" aria-hidden /> Live
              </span>
            </div>

            {jobs.length === 0 ? (
              <div className="mt-4 rounded-control border border-line bg-slate-100 p-4 text-sm">
                <p className="font-bold">Post your first job</p>
                <p className="mt-1 text-muted">Describe what you need and local providers can send offers.</p>
                <div className="mt-3">
                  <ButtonLink href="/post-job">Post a job</ButtonLink>
                </div>
              </div>
            ) : myReviewsResult.error ? (
              // The reviews this customer has already written could not be
              // read, so which jobs still need a review is unknown. Saying
              // "you are all caught up" would be a guess.
              <div className="mt-4 rounded-control border border-line bg-slate-100 p-4 text-sm">
                <p className="font-bold">Your reviews could not be read</p>
                <p className="mt-1 text-muted">
                  We could not check which jobs you have already reviewed, so
                  the review prompts are not shown. Your offers are listed
                  above as normal.
                </p>
              </div>
            ) : jobsWithOffers.length === 0 && jobsToReview.length === 0 ? (
              <div className="mt-4 rounded-control border border-line bg-slate-100 p-4 text-sm">
                <p className="font-bold">You&apos;re all caught up</p>
                <p className="mt-1 text-muted">No new offers or reviews to action right now. We&apos;ll show updates here when providers respond.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {jobsWithOffers.slice(0, 3).map((job) => (
                  <Link
                    key={job.id}
                    href={`/jobs/${job.id}`}
                    className="flex items-center justify-between gap-3 rounded-control border border-line px-4 py-3 text-sm hover:bg-info-bg"
                    style={{ textDecoration: "none" }}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">Review offers for “{job.title}”</p>
                      <p className="mt-0.5 text-muted">{job.provider_offers?.[0]?.count ?? 0} offer{(job.provider_offers?.[0]?.count ?? 0) === 1 ? "" : "s"} waiting</p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link>
                ))}
                {jobsToReview.slice(0, 2).map((job) => (
                  <Link
                    key={`review-${job.id}`}
                    href={`/jobs/${job.id}`}
                    className="flex items-center justify-between gap-3 rounded-control border border-line px-4 py-3 text-sm hover:bg-info-bg"
                    style={{ textDecoration: "none" }}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">Leave a review for “{job.title}”</p>
                      <p className="mt-0.5 text-muted">Job completed — share feedback when you&apos;re ready.</p>
                    </div>
                    <Star className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link>
                ))}
                {jobsToReview.length > 2 ? (
                  <p className="text-sm text-muted">
                    {jobsToReview.length - 2} more completed job
                    {jobsToReview.length - 2 === 1 ? "" : "s"} are waiting for a review from you.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="font-bold">Job progress</p>
            <p className="mt-1 text-sm text-muted">A quick view of where your jobs are.</p>
            <div className="mt-4 space-y-3">
              {progress.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{item.label}</span>
                    <span className="text-muted">{item.value}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.round((item.value / totalForProgress) * 100)}%`, background: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-control border border-line bg-slate-100 p-3 text-sm">
              <p className="font-bold text-foreground">{jobs.length} total job{jobs.length === 1 ? "" : "s"}</p>
              <p className="mt-1 text-muted">Keep job details clear to get better offers.</p>
            </div>
          </div>
        </div>

        {visible.length > 0 ? (
          <div className="mt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2>All jobs</h2>
                <p className="mt-1 text-sm text-muted">Open a job to review offers, reply, or close it.</p>
              </div>
              {statusFilter ? (
                <Link href="/jobs" className="text-sm font-bold text-primary underline underline-offset-4">Clear filter</Link>
              ) : null}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {visible.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  action={
                    <Link
                      href={`/jobs/${job.id}`}
                      className="inline-flex min-h-10 items-center rounded-control border border-primary px-4 text-sm font-bold text-primary hover:bg-info-bg"
                    >
                      Open job
                    </Link>
                  }
                />
              ))}
            </div>
          </div>
        ) : query ? (
          <EmptyState
            title="No jobs match your search"
            description={`Nothing in your jobs matches “${query}”. Try a different word, or clear the search.`}
          />
        ) : statusFilter ? (
          <EmptyState
            title="No jobs in this view"
            description="There are no jobs matching this filter right now."
            action={<ButtonLink href="/jobs" variant="secondary">Show all jobs</ButtonLink>}
          />
        ) : (
          <EmptyState
            title="No jobs yet"
            description={`Post your first job and matching ${REVIEWED_PROVIDERS} can send you an offer.`}
            action={<ButtonLink href="/post-job">Post a job</ButtonLink>}
          />
        )}
      </DataState>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-surface border border-line bg-surface p-5 text-sm">
          <p className="font-bold">Your reviews</p>
          <DataState
            error={reviewsResult.error ?? summaryResult.error}
            title="Your reviews could not be loaded"
            description="The reviews on this account could not be read, so this panel is empty for a reason other than there being no reviews."
            retryHref="/jobs"
          >
            <div className="mt-3">
              <ReviewScore
                summary={summaryResult.data}
                subject="customer"
                emptyText="No one has reviewed you yet. A customer and the provider they hired can each leave a review after a job is completed."
              />
            </div>
            <div className="mt-4">
              <ReviewList
                reviews={reviewsResult.data}
                totalCount={summaryResult.data.count}
                emptyText="You have not received any written reviews yet. A review appears here after a job is completed and the other side leaves one."
              />
            </div>
          </DataState>
        </div>
        <div className="rounded-surface border border-line bg-surface p-5 text-sm">
          <p className="font-bold">Need help or want to make a complaint?</p>
          <p className="mt-1 text-muted">
            If something went wrong with a job or an offer, open the job and use the report form, or contact us directly.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/contact" className="font-bold text-primary underline underline-offset-4">Contact support / make a complaint</Link>
            <Link href="/account" className="font-bold text-primary underline underline-offset-4">Account settings</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="dash-page">
      <Suspense
        fallback={
          <div className="space-y-4" aria-hidden>
            <div className="h-12 w-64 rounded bg-slate-100" />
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
