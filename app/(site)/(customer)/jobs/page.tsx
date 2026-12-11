import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Briefcase, CheckCircle2, MessageSquare } from "lucide-react";
import { requireCustomer } from "@/lib/permissions";
import { getCustomerJobs } from "@/lib/data/jobs";
import { JobCard } from "@/components/mend/job-card";
import { EmptyState } from "@/components/mend/tag";
import { ButtonLink } from "@/components/ui/button";
import { SearchBox } from "@/components/dash/search-box";
import { matchesQuery, normaliseQuery } from "@/lib/search";

export const metadata: Metadata = { title: "My jobs" };

type SearchParams = Promise<{ q?: string; status?: string }>;

async function JobsContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const context = await requireCustomer("/jobs");
  const jobs = await getCustomerJobs(context.user.id);
  const query = normaliseQuery(params.q);
  const statusFilter = params.status ?? "";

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

  const stats = [
    {
      label: "Open jobs",
      value: openJobs,
      Icon: Briefcase,
      tone: "blue" as const,
      href: "/jobs?status=open",
      meta: "Jobs still taking offers",
    },
    {
      label: "Offers received",
      value: offers,
      Icon: MessageSquare,
      tone: "orange" as const,
      href: "/jobs?status=offers",
      meta: "Offers across your jobs",
    },
    {
      label: "Closed jobs",
      value: closedJobs,
      Icon: CheckCircle2,
      tone: "green" as const,
      href: "/jobs?status=closed",
      meta: "Jobs you closed or completed",
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Customer view</p>
          <h1 className="mt-2">Jobs I&apos;ve posted</h1>
          <p className="mt-2 text-muted">
            Jobs you have posted, with their status and offers. Open a job to review offers, reply, or close it.
          </p>
        </div>
        <div className="w-full sm:w-auto">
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

      {completedJobs.length > 0 ? (
        <div className="mt-6 rounded-surface border border-line bg-surface p-5">
          <p className="font-bold">Completed jobs</p>
          <p className="mt-1 text-sm text-muted">Leave a review for completed jobs, or make a complaint if something went wrong.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {completedJobs.slice(0, 4).map((job) => (
              <Link key={job.id} href={`/jobs/${job.id}`} className="inline-flex min-h-10 items-center rounded-control border border-line-strong px-4 text-sm font-bold text-primary hover:bg-info-bg">
                Review: {job.title}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {visible.length > 0 ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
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
      ) : query ? (
        <EmptyState
          title="No jobs match your search"
          description={`Nothing in your jobs matches “${query}”. Try a different word, or clear the search.`}
        />
      ) : (
        <EmptyState
          title="No jobs yet"
          description="Post your first job and matching approved providers can send you an offer."
          action={<ButtonLink href="/post-job">Post a job</ButtonLink>}
        />
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-surface border border-line bg-surface p-5 text-sm">
          <p className="font-bold">Your reviews</p>
          <p className="mt-1 text-muted">
            <span className="font-bold text-foreground">No reviews yet.</span>{" "}
            This customer currently doesn&apos;t have any reviews. After a completed job, you and the provider can leave feedback.
          </p>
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
