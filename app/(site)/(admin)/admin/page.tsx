import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Briefcase,
  Clock3,
  Flag,
  MessageSquare,
  Store,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getAdminCounts, getAdminProviders, getAdminReports } from "@/lib/data/admin";
import { getPilotReporting, JOB_OUTCOME_LABELS, PERFORMANCE_WINDOWS } from "@/lib/data/admin-reporting";
import { getSiteSettings } from "@/lib/data/settings";
import { StatusBadge } from "@/components/mend/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { DashAlert } from "@/components/dash/dash-alert";
import { AdminQueue, AdminStat, AdminTable } from "@/components/dash/admin-widgets";
import { DataState } from "@/components/dash/data-state";
import { auditEntityLabel } from "@/lib/audit-labels";

export const metadata: Metadata = { title: "Admin overview" };

type SearchParams = Promise<{ ok?: string; error?: string; period?: string }>;

/** A share of a whole, as a percentage. Null when the whole is empty. */
function percent(part: number, whole: number) {
  if (whole === 0) return null;
  return Math.round((part / whole) * 100);
}

/** How a record reads once it has been waiting a while. */
function ageLabel(ageDays: number) {
  if (ageDays === 0) return "today";
  return `${ageDays} day${ageDays === 1 ? "" : "s"} ago`;
}

async function AdminContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await requireAdmin();

  // The review target is the admin's own setting, and the queue measures
  // against it. The overview has to measure against the same number, or the
  // two pages disagree about which applications are late.
  const settingsResult = await getSiteSettings();
  const reviewTarget = settingsResult.data.review_turnaround ?? "";
  const reviewTargetMatch = reviewTarget.match(/(\d+)/);
  const reviewTargetDays = reviewTargetMatch ? Number(reviewTargetMatch[1]) : 2;

  const [countsResult, pendingResult, reportsResult, reporting] =
    await Promise.all([
      getAdminCounts(),
      getAdminProviders("pending", undefined, undefined, reviewTargetDays),
      getAdminReports(),
      getPilotReporting(params.period),
    ]);

  const counts = countsResult.data;
  const pending = pendingResult.data;
  const reports = reportsResult.data;
  const settings = settingsResult.data;
  const openReports = reports.filter((report) => report.status === "open");
  const funnel = reporting.funnel;
  const outcomes = reporting.outcomes;
  const openNow = reporting.openNow;
  const isOpenNow = reporting.window.openOnly;

  // The overdue counts come from the live queue, so they are the same
  // numbers the queue itself shows. A card that says "3 pending" without
  // saying how many of those have been waiting too long is a card that
  // hides the work.
  const overdueApplications = openNow.overdueApplications;
  const overdueReports = openNow.overdueReports;
  const overdueJobs = openNow.overdueJobs;

  const cards = [
    {
      label: "Pending providers",
      value: counts.pendingProviders,
      href: "/admin/providers?status=pending",
      Icon: UserCheck,
      tone: "amber",
      meta:
        overdueApplications > 0
          ? `${overdueApplications} overdue — ${percent(counts.pendingProviders, openNow.totalProviders) ?? 0}% of providers`
          : `${percent(counts.pendingProviders, openNow.totalProviders) ?? 0}% of providers, none overdue`,
    },
    {
      label: "Approved providers",
      value: counts.approvedProviders,
      href: "/admin/providers?status=approved",
      Icon: Users,
      tone: "green",
      meta: `${percent(counts.approvedProviders, openNow.totalProviders) ?? 0}% of provider applications`,
    },
    {
      label: "Jobs taking offers",
      value: counts.openJobs,
      href: "/admin/jobs?status=taking_offers",
      Icon: Briefcase,
      tone: "blue",
      meta:
        overdueJobs > 0
          ? `${overdueJobs} with no offer after 7 days`
          : "All have had an offer",
    },
    {
      label: "Closed jobs",
      value: counts.closedJobs,
      href: "/admin/jobs?status=closed",
      Icon: MessageSquare,
      tone: "neutral",
      meta: `${percent(counts.closedJobs, openNow.totalJobs) ?? 0}% of all jobs`,
    },
    {
      label: "Offers",
      value: counts.offers,
      href: "/admin/offers",
      Icon: MessageSquare,
      tone: "orange",
      meta: "Sent by providers",
    },
    {
      label: "Open reports",
      value: counts.openReports,
      href: "/admin/reports",
      Icon: Flag,
      tone: "purple",
      meta:
        overdueReports > 0
          ? `${overdueReports} overdue`
          : `${percent(counts.openReports, openNow.totalReports) ?? 0}% of all reports`,
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin dashboard</p>
          <h1 className="mt-2">Marketplace overview</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            Everything your marketplace needs, in one calm place. Review
            providers, moderate content, and keep the pilot running smoothly.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/settings">Public copy &amp; settings</ButtonLink>
          <ButtonLink href="/admin/audit" variant="secondary">
            Audit history
          </ButtonLink>
        </div>
      </div>

      {/* ---------------------------------------------------------------
          The scope. "Open now" and the last 7 or 30 days answer different
          questions, so the overview never mixes them.
      --------------------------------------------------------------- */}
      <nav aria-label="Overview scope" className="dash-pills mt-6">
        {PERFORMANCE_WINDOWS.map((window) => {
          const active = reporting.window.key === window.key;
          return (
            <Link
              key={window.key}
              href={`/admin?period=${window.key}`}
              aria-current={active ? "true" : undefined}
            >
              {window.label}
            </Link>
          );
        })}
      </nav>
      <p className="mt-2 text-sm text-muted">
        {isOpenNow
          ? "Showing what is open right now. Nothing here is limited to a time window."
          : `Showing what happened in the ${reporting.window.label.toLowerCase()}. The queues below are still live.`}
      </p>

      {params.ok ? <DashAlert tone="success">{params.ok}</DashAlert> : null}
      {params.error ? <DashAlert tone="danger">{params.error}</DashAlert> : null}

      {reporting.errors.length > 0 ? (
        <DashAlert tone="danger">
          Some figures could not be loaded: {reporting.errors.join(", ")}. The
          counts below may be incomplete. Try refreshing, and check the
          database connection if it keeps happening.
        </DashAlert>
      ) : null}

      {reporting.excluded.jobs + reporting.excluded.providers > 0 ? (
        <DashAlert tone="info">
          <strong>Test records are excluded from these figures.</strong>{" "}
          {reporting.excluded.jobs} job
          {reporting.excluded.jobs === 1 ? "" : "s"} and{" "}
          {reporting.excluded.providers} provider
          {reporting.excluded.providers === 1 ? "" : "s"} are marked as test
          records, so they never appear in the pilot numbers.
        </DashAlert>
      ) : null}

      {/* ---------------------------------------------------------------
          What needs my attention today
      --------------------------------------------------------------- */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2>What needs my attention today</h2>
            <p className="mt-1 text-sm text-muted">
              Live queues, counted right now. The age shows how long each item
              has been waiting, and each row opens the record itself.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <AdminQueue
            title={reporting.attention.provider.title}
            description={reporting.attention.provider.description}
            emptyMessage={reporting.attention.provider.emptyMessage}
            href={reporting.attention.provider.href}
            items={reporting.attention.provider.items}
          />
          <AdminQueue
            title={reporting.attention.customer.title}
            description={reporting.attention.customer.description}
            emptyMessage={reporting.attention.customer.emptyMessage}
            href={reporting.attention.customer.href}
            items={reporting.attention.customer.items}
            showKind
            overdueLabel="Waiting a while"
          />
        </div>
      </section>

      {/* ---------------------------------------------------------------
          The scope-dependent figures
      --------------------------------------------------------------- */}
      {isOpenNow ? (
        <section className="mt-10">
          <h2>Open right now</h2>
          <p className="mt-1 text-sm text-muted">
            Everything still live on the marketplace, counted at this moment.
            The percentage is the share of the whole it represents.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStat
              label="Jobs open"
              value={openNow.openJobs}
              detail={`${percent(openNow.openJobs, openNow.totalJobs) ?? 0}% of ${openNow.totalJobs} jobs are still open for offers`}
              href="/admin/jobs?status=taking_offers"
              tone={openNow.openJobs > 0 ? "warn" : "good"}
            />
            <AdminStat
              label="Open jobs with no offer"
              value={openNow.openJobsWithoutOffer}
              detail={
                openNow.openJobsWithoutOffer === 0
                  ? "Every open job has had at least one offer"
                  : `${openNow.openJobsWithoutOffer} of ${openNow.openJobs} open jobs have had no offer${overdueJobs > 0 ? `, ${overdueJobs} for over a week` : ""}`
              }
              href="/admin/jobs?no_offers=1"
              tone={openNow.openJobsWithoutOffer > 0 ? "bad" : "good"}
            />
            <AdminStat
              label="Applications awaiting review"
              value={openNow.pendingApplications}
              detail={
                openNow.pendingApplications === 0
                  ? "No provider is waiting on a decision"
                  : `${percent(openNow.pendingApplications, openNow.totalProviders) ?? 0}% of provider applications are pending${overdueApplications > 0 ? `, ${overdueApplications} past the review target` : ""}`
              }
              href="/admin/providers?status=pending"
              tone={overdueApplications > 0 ? "bad" : openNow.pendingApplications > 0 ? "warn" : "good"}
            />
            <AdminStat
              label="Reports awaiting a reply"
              value={openNow.openReports}
              detail={
                openNow.openReports === 0
                  ? "Nothing has been reported"
                  : `${percent(openNow.openReports, openNow.totalReports) ?? 0}% of all reports are still open${overdueReports > 0 ? `, ${overdueReports} over a week old` : ""}`
              }
              href="/admin/reports"
              tone={overdueReports > 0 ? "bad" : openNow.openReports > 0 ? "warn" : "good"}
            />
          </div>
        </section>
      ) : (
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2>Pilot performance</h2>
              <p className="mt-1 text-sm text-muted">
                Jobs posted in the {reporting.window.label.toLowerCase()}, and
                what happened to them.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStat
              label="Jobs posted"
              value={funnel.jobsPosted}
              detail={`${reporting.window.label.toLowerCase()}, test records excluded`}
              href="/admin/jobs"
            />
            <AdminStat
              label="Jobs that got an offer"
              value={funnel.jobsWithOffer}
              detail={
                funnel.offerRate === null
                  ? "No jobs posted in this period"
                  : `${funnel.jobsWithOffer} of ${funnel.jobsPosted} jobs received at least one offer (${funnel.offerRate}%)`
              }
              href="/admin/jobs?status=receiving_offers"
              tone={
                funnel.offerRate === null ? "neutral" : funnel.offerRate >= 70 ? "good" : "warn"
              }
            />
            <AdminStat
              label="Jobs with no offer"
              value={funnel.jobsWithoutOffer}
              detail={
                funnel.jobsPosted === 0
                  ? "No jobs posted in this period"
                  : `${funnel.jobsWithoutOffer} of ${funnel.jobsPosted} jobs received no offer at all`
              }
              href="/admin/jobs?no_offers=1"
              tone={funnel.jobsWithoutOffer > 0 ? "warn" : "good"}
            />
            <AdminStat
              label="Median time to first offer"
              value={
                funnel.medianHoursToFirstOffer === null
                  ? "—"
                  : funnel.medianHoursToFirstOffer < 24
                    ? `${funnel.medianHoursToFirstOffer}h`
                    : `${Math.round((funnel.medianHoursToFirstOffer / 24) * 10) / 10}d`
              }
              detail={
                funnel.medianHoursToFirstOffer === null
                  ? "Measured from the job being posted to its first offer"
                  : `Measured from the job being posted to its first offer. ${funnel.totalOffers} offer${funnel.totalOffers === 1 ? "" : "s"} sent in total`
              }
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="rounded-surface border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2">
                <TrendingUp className="size-4 text-primary" aria-hidden />
                <h3 className="font-bold">Are customers actually finding help?</h3>
              </div>
              <p className="mt-1 text-sm text-muted">
                What happened to the jobs posted in this period. A job is
                &ldquo;matched&rdquo; when a provider&apos;s offer was accepted.
              </p>

              <ul className="mt-4 space-y-2 text-sm">
                {(
                  [
                    "completed",
                    "matched",
                    "cancelled",
                    "closed_no_match",
                    "removed",
                    "open",
                  ] as const
                ).map((key) => {
                  const count = outcomes.counts[key];
                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0"
                    >
                      <span className="text-foreground">
                        {JOB_OUTCOME_LABELS[key]}
                      </span>
                      <span className="font-bold tabular-nums">{count}</span>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-4 rounded-control border border-line bg-slate-100 p-3 text-sm text-muted">
                {outcomes.closedTotal} job
                {outcomes.closedTotal === 1 ? "" : "s"} closed in this period.{" "}
                {outcomes.counts.closed_no_match} closed with no recorded
                outcome.
              </p>
            </section>

            <section className="rounded-surface border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Store className="size-4 text-primary" aria-hidden />
                <h3 className="font-bold">Where might we expand next?</h3>
              </div>
              <p className="mt-1 text-sm text-muted">
                People who joined the waitlist for an area ROS has not reached
                yet.
              </p>

              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-bold text-foreground">
                  {reporting.waitlist.total}
                </span>
                <span className="text-sm text-muted">on the waitlist</span>
                <Link
                  href="/admin/waitlist"
                  className="text-sm font-bold text-primary underline underline-offset-4"
                >
                  Open the waitlist
                </Link>
              </div>

              {reporting.waitlist.byDistrict.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    By area
                  </p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {reporting.waitlist.byDistrict.slice(0, 6).map((row) => (
                      <li
                        key={row.name}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="text-foreground">{row.name}</span>
                        <span className="font-bold tabular-nums">{row.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {reporting.waitlist.capturesService ? (
                <div className="mt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    By service wanted
                  </p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {reporting.waitlist.byService.slice(0, 6).map((row) => (
                      <li
                        key={row.name}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="text-foreground">{row.name}</span>
                        <span className="font-bold tabular-nums">{row.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-4 rounded-control border border-line bg-slate-100 p-3 text-sm text-muted">
                  The waitlist form records an email and a postcode only. It does
                  not yet ask which service the person wants, so demand cannot
                  be split by service yet.
                </p>
              )}
            </section>
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------------
          Coverage
      --------------------------------------------------------------- */}
      <section className="mt-10">
        <div>
          <h2>Where do we need more providers?</h2>
          <p className="mt-1 text-sm text-muted">
            Jobs {reporting.coverage.scopeLabel} against the providers who
            cover the same service or area. A provider counts as active if they{" "}
            {reporting.coverage.recentWindowLabel}.
          </p>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-surface border border-line bg-surface p-5">
            <AdminTable
              caption="By service"
              headers={["Service", "Jobs", "Open, no offer", "Providers", "Active"]}
              rows={reporting.coverage.byCategory.map((row) => [
                { value: row.name },
                { value: row.jobsPosted },
                {
                  value: row.openJobsWithoutOffer,
                  emphasis:
                    row.openJobsWithoutOffer > 0 && row.approvedProviders === 0,
                },
                { value: row.approvedProviders },
                { value: row.activeProviders },
              ])}
              emptyMessage="No jobs or providers in this period."
            />
          </div>

          <div className="rounded-surface border border-line bg-surface p-5">
            <AdminTable
              caption="By pilot postcode district"
              headers={["District", "Jobs", "Open, no offer", "Providers", "Active"]}
              rows={reporting.coverage.byDistrict.map((row) => [
                { value: row.name },
                { value: row.jobsPosted },
                {
                  value: row.openJobsWithoutOffer,
                  emphasis:
                    row.openJobsWithoutOffer > 0 && row.approvedProviders === 0,
                },
                { value: row.approvedProviders },
                { value: row.activeProviders },
              ])}
              emptyMessage="No jobs or providers in this period."
            />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------
          Counts at a glance
      --------------------------------------------------------------- */}
      <section className="mt-10">
        <h2>Counts at a glance</h2>
        <p className="mt-1 text-sm text-muted">
          Live totals, counted right now. Click any card to open the records
          behind the number.
        </p>
        <DataState
          error={countsResult.error}
          title="The counts could not be loaded"
          description="The figures below are missing because the database could not be read. Nothing here has been counted as zero."
          retryHref="/admin"
        >
          <div className="dash-kpi-grid mt-4">
            {cards.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className={`dash-kpi dash-kpi-${card.tone}`}
                style={{ textDecoration: "none" }}
              >
                <div className="dash-kpi-top">
                  <span className="dash-kpi-label">{card.label}</span>
                  <span className="dash-kpi-icon">
                    <card.Icon aria-hidden />
                  </span>
                </div>
                <p className="dash-kpi-value">{card.value}</p>
                <span className="dash-kpi-meta">
                  {card.meta}
                  <ArrowUpRight className="size-3" aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </DataState>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2>Providers waiting for review</h2>
              <p className="mt-1 text-sm text-muted">
                Approve, ask for more info, or reject applications. The age is
                how long the application has been waiting.
              </p>
            </div>
            <Link
              href="/admin/providers?status=pending"
              className="text-sm font-bold text-primary underline underline-offset-4"
            >
              See all
            </Link>
          </div>
          <DataState
            error={pendingResult.error}
            title="The queue could not be loaded"
            description="These applications could not be read, so this list is empty for a reason other than there being nothing to review."
            retryHref="/admin/providers?status=pending"
          >
            {pending.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {pending.slice(0, 5).map((provider) => (
                  <li key={provider.user_id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/providers/${provider.user_id}`}
                          className="font-bold text-primary underline underline-offset-4"
                        >
                          {provider.display_name}
                        </Link>
                        <p className="mt-1 text-sm text-muted">
                          {provider.service_districts.join(", ") || "No districts set"}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-muted">
                          <Clock3 className="size-3.5" aria-hidden />
                          Submitted {ageLabel(provider.waiting_days)}
                          {provider.is_overdue ? (
                            <span className="rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">
                              Overdue
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <StatusBadge kind="provider" status={provider.status} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-muted">No applications awaiting review.</p>
            )}
          </DataState>
        </section>

        <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2>Open reports</h2>
              <p className="mt-1 text-sm text-muted">
                Recent issues reported by users. Each one opens the record it
                is about.
              </p>
            </div>
            <Link
              href="/admin/reports"
              className="text-sm font-bold text-primary underline underline-offset-4"
            >
              See all
            </Link>
          </div>
          <DataState
            error={reportsResult.error}
            title="The reports could not be loaded"
            description="These reports could not be read, so this list is empty for a reason other than there being nothing to review."
            retryHref="/admin/reports"
          >
            {openReports.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {openReports.slice(0, 5).map((report) => {
                  const targetLabel = auditEntityLabel(report.target_type);
                  return (
                    <li key={report.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge kind="report" status={report.status} />
                        <span className="text-sm font-bold capitalize">
                          {targetLabel}
                        </span>
                        <span className="flex flex-wrap items-center gap-1 text-xs font-bold text-muted">
                          <Clock3 className="size-3.5" aria-hidden />
                          Raised {ageLabel(report.age_days)}
                          {report.age_days > 7 ? (
                            <span className="rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">
                              Overdue
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">
                        {report.reason}
                      </p>
                      <Link
                        href={
                          report.target_type === "job"
                            ? `/jobs/${report.target_id}`
                            : report.target_type === "provider"
                              ? `/admin/providers/${report.target_id}`
                              : "/admin/reports"
                        }
                        className="mt-2 inline-block text-sm font-bold text-primary underline underline-offset-4"
                      >
                        Open the {targetLabel.toLowerCase()}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-muted">No open reports.</p>
            )}
          </DataState>
        </section>
      </div>

      <section className="mt-8 rounded-surface border border-line bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Public copy and settings</h2>
            <p className="mt-1 text-sm text-muted">
              These values change what customers read on the public site.
            </p>
          </div>
          <ButtonLink href="/admin/settings">Open settings</ButtonLink>
        </div>

        <DataState
          error={settingsResult.error}
          title="The settings could not be loaded"
          description="Your public copy could not be read, so the list below is empty for a reason other than there being nothing set."
          retryHref="/admin"
        >
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            {Object.entries(settings).map(([key, value]) => (
              <div
                key={key}
                className="rounded-control border border-line bg-slate-100 p-3"
              >
                <dt className="font-bold text-foreground">
                  {key.replace(/_/g, " ")}
                </dt>
                <dd className="mt-1 line-clamp-2 text-muted">{value}</dd>
              </div>
            ))}
          </dl>
        </DataState>
      </section>
    </div>
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-72 rounded bg-slate-100" />
          <div className="h-32 rounded-surface bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}
