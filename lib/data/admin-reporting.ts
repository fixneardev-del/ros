import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { auditEntityLabel } from "@/lib/audit-labels";

/**
 * The numbers the admin dashboard runs on.
 *
 * Everything here is computed from the real tables rather than stored as a
 * summary, so the figures can never drift from the records they describe.
 *
 * Two rules run through all of it:
 *
 * 1. Test records are excluded. A profile marked as a test record takes its
 *    jobs, offers and reports out of the live figures, and the dashboard
 *    says how many were left out.
 * 2. Every figure says what it counts. The live queues are counted as they
 *    are right now; the performance figures are counted over a period, and
 *    the two are never mixed.
 */

export type PerformancePeriod = "now" | "7" | "30" | "all";

export interface PerformanceWindow {
  key: PerformancePeriod;
  label: string;
  /** Days back from now. Null means since the pilot started. */
  days: number | null;
  since: string | null;
  /**
   * True for the "Open now" scope.
   *
   * "Open now" is not a time window. It is the current state of the
   * marketplace: the jobs that are open, the applications waiting for a
   * decision and the reports waiting for a reply. Counting those "in the last
   * 30 days" would answer a different question, so the scope is separate
   * from the period and the overview says which one it is showing.
   */
  openOnly: boolean;
}

export const PERFORMANCE_WINDOWS: PerformanceWindow[] = [
  { key: "now", label: "Open now", days: null, since: null, openOnly: true },
  { key: "7", label: "Last 7 days", days: 7, since: null, openOnly: false },
  { key: "30", label: "Last 30 days", days: 30, since: null, openOnly: false },
  { key: "all", label: "Since launch", days: null, since: null, openOnly: false },
];

export function performanceWindow(key: string | undefined): PerformanceWindow {
  return (
    PERFORMANCE_WINDOWS.find((window) => window.key === key) ??
    PERFORMANCE_WINDOWS[0]
  );
}

/** How a job ended up. A closed job with no recorded outcome is unknown. */
export type JobOutcome =
  | "completed"
  | "matched"
  | "cancelled"
  | "closed_no_match"
  | "removed"
  | "open";

export const JOB_OUTCOME_LABELS: Record<JobOutcome, string> = {
  completed: "Completed work",
  matched: "Matched, not marked complete",
  cancelled: "Cancelled",
  closed_no_match: "Closed with no match",
  removed: "Removed by an admin",
  open: "Still open",
};

export interface AttentionItem {
  id: string;
  title: string;
  detail: string;
  /** Whole days since the record arrived. */
  ageDays: number;
  /** True when the record is past the published review target. */
  overdue: boolean;
  /** A direct route to the record itself. */
  href: string;
  /** A route to the filtered queue the record belongs to. */
  queueHref: string;
  kind: "provider" | "customer" | "report";
}

export interface AttentionQueue {
  title: string;
  description: string;
  items: AttentionItem[];
  emptyMessage: string;
  href: string;
}

/**
 * The state of the marketplace right now, as opposed to what happened over a
 * period. This is the "Open now" scope: what is still open, what is waiting
 * on the admin, and how much of it has been waiting too long.
 */
export interface OpenNowSummary {
  /** Jobs still open for offers. */
  openJobs: number;
  /** Open jobs nobody has sent an offer on. */
  openJobsWithoutOffer: number;
  /** Provider applications waiting for a decision. */
  pendingApplications: number;
  /** Reports waiting for a reply. */
  openReports: number;
  /** Applications past the published review target. */
  overdueApplications: number;
  /** Open jobs with no offer past the customer threshold. */
  overdueJobs: number;
  /** Reports past the customer threshold. */
  overdueReports: number;
  /** Totals the percentages are worked out against. */
  totalJobs: number;
  totalProviders: number;
  totalReports: number;
}

export interface OfferFunnel {
  jobsPosted: number;
  jobsWithOffer: number;
  jobsWithoutOffer: number;
  /** Share of posted jobs that received at least one offer. */
  offerRate: number | null;
  /** Every offer sent, including several offers on the same job. */
  totalOffers: number;
  /** Median hours from a job being posted to its first offer. */
  medianHoursToFirstOffer: number | null;
  /** Jobs still open that nobody has offered on. */
  openJobsWithNoOffer: number;
}

export interface OutcomeBreakdown {
  counts: Record<JobOutcome, number>;
  /** Jobs closed in the period, split by outcome. */
  closedTotal: number;
}

export interface CoverageRow {
  key: string;
  name: string;
  jobsPosted: number;
  /**
   * Open jobs where nobody has sent an offer. A closed job with no offer is
   * a job that finished without a match, not one still going unanswered, so
   * it is not counted here.
   */
  openJobsWithoutOffer: number;
  approvedProviders: number;
  /** Approved providers who sent an offer inside the recent window. */
  activeProviders: number;
}

export interface CoverageBreakdown {
  byCategory: CoverageRow[];
  byDistrict: CoverageRow[];
  /** The window used for "recently sent an offer". */
  recentWindowLabel: string;
  /** What the job figures in this breakdown cover. */
  scopeLabel: string;
}

export interface WaitlistSummary {
  total: number;
  byDistrict: Array<{ name: string; count: number }>;
  byService: Array<{ name: string; count: number }>;
  /** Whether the form captured a requested service at all. */
  capturesService: boolean;
}

export interface ExcludedTestRecords {
  jobs: number;
  providers: number;
  offers: number;
  waitlist: number;
}

export interface PilotReporting {
  attention: {
    provider: AttentionQueue;
    customer: AttentionQueue;
  };
  funnel: OfferFunnel;
  outcomes: OutcomeBreakdown;
  coverage: CoverageBreakdown;
  waitlist: WaitlistSummary;
  excluded: ExcludedTestRecords;
  window: PerformanceWindow;
  /** The current state of the marketplace, counted right now. */
  openNow: OpenNowSummary;
  /** Set when a source could not be read, so the page can say so. */
  errors: string[];
}

interface JobRow {
  id: string;
  customer_id: string;
  category_id: string;
  title: string;
  status: string;
  postcode_district: string;
  created_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
  accepted_offer_id: string | null;
  removed_at: string | null;
  customer_is_test: boolean;
}

interface OfferRow {
  id: string;
  job_id: string;
  provider_id: string;
  created_at: string;
  provider_is_test: boolean;
}

interface ProviderRow {
  user_id: string;
  display_name: string;
  status: string;
  created_at: string;
  is_test: boolean;
  service_districts: string[];
  service_category_ids: string[];
}

interface ReportRow {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  status: string;
  priority: string;
  created_at: string;
  assigned_to: string | null;
  assignee_name: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween(from: string, to: number) {
  return Math.max(0, Math.floor((to - new Date(from).getTime()) / DAY_MS));
}

function hoursBetween(from: string, to: string) {
  return (new Date(to).getTime() - new Date(from).getTime()) / 3_600_000;
}

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) return sorted[middle];

  return (sorted[middle - 1] + sorted[middle]) / 2;
}

function percent(part: number, whole: number) {
  if (whole === 0) return null;
  return Math.round((part / whole) * 100);
}

function outcomeOf(job: JobRow): JobOutcome {
  if (job.status === "removed" || job.removed_at) return "removed";
  if (job.status === "closed" || job.completed_at || job.cancelled_at) {
    if (job.completed_at) return "completed";
    if (job.accepted_offer_id) return "matched";
    if (job.cancelled_at) return "cancelled";
    return "closed_no_match";
  }
  return "open";
}

/**
 * The published promise on the site is that applications are reviewed within
 * two working days. This reads the copy from the settings so the queue and
 * the promise can never disagree.
 */
async function getReviewTargetDays(): Promise<number> {
  const copy = await getSettingValue("review_turnaround");
  const match = /(\d+)\s*working day/i.exec(copy);
  return match ? Number(match[1]) : 2;
}

async function getSettingValue(key: string): Promise<string> {
  if (!isSupabaseConfigured()) return "";
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  return (data as { value: string } | null)?.value ?? "";
}

/**
 * Builds everything the admin overview shows.
 *
 * The whole pilot dataset is read once and every figure is derived from it.
 * For a pilot this is a few hundred rows; the alternative, a query per
 * panel, would be slower and could show numbers from different moments.
 */
export async function getPilotReporting(
  periodKey: string | undefined,
): Promise<PilotReporting> {
  const window = performanceWindow(periodKey);
  const errors: string[] = [];

  const now = Date.now();
  const periodStart = window.days
    ? new Date(now - window.days * DAY_MS).toISOString()
    : null;

  if (!isSupabaseConfigured()) {
    return emptyReporting(window);
  }

  const supabase = await createServerSupabase();

  const [jobsResult, offersResult, providersResult, reportsResult, waitlistResult, categoriesResult, districtsResult, reviewTarget] =
    await Promise.all([
      supabase
        .from("job_requests")
        .select(
          "id, customer_id, category_id, title, status, postcode_district, created_at, completed_at, cancelled_at, accepted_offer_id, removed_at, customer:profiles!job_requests_customer_id_fkey(is_test)",
        )
        .limit(5000),
      supabase
        .from("provider_offers")
        .select(
          // `provider_offers.provider_id` points at `provider_profiles`, not
          // at `profiles`, so the test flag is reached through the provider
          // profile and on to the account behind it.
          "id, job_id, provider_id, created_at, provider:provider_profiles!provider_offers_provider_id_fkey(profile:profiles!provider_profiles_user_id_fkey(is_test))",
        )
        .limit(10000),
      supabase
        .from("provider_profiles")
        .select(
          "user_id, display_name, status, created_at, service_districts, provider_services(category_id), profile:profiles!provider_profiles_user_id_fkey(is_test)",
        )
        .limit(5000),
      supabase
        .from("reports")
        .select(
          "id, target_type, target_id, reason, status, priority, created_at, assigned_to, assignee:profiles!reports_assigned_to_fkey(full_name)",
        )
        .limit(2000),
      supabase.from("interest_signups").select("email, postcode, district, service, created_at").limit(5000),
      supabase.from("service_categories").select("id, name, parent_id").limit(500),
      supabase.from("locations").select("postcode_district, area_name").limit(200),
      getReviewTargetDays(),
    ]);

  if (jobsResult.error) errors.push("jobs");
  if (offersResult.error) errors.push("offers");
  if (providersResult.error) errors.push("providers");
  if (reportsResult.error) errors.push("reports");
  if (waitlistResult.error) errors.push("waitlist");

  const jobs = ((jobsResult.data ?? []) as unknown as Array<
    Omit<JobRow, "customer_is_test"> & { customer: { is_test: boolean } | null }
  >).map((row) => ({ ...row, customer_is_test: row.customer?.is_test ?? false }));

  const offers = ((offersResult.data ?? []) as unknown as Array<
    Omit<OfferRow, "provider_is_test"> & { provider: { is_test: boolean } | null }
  >).map((row) => ({ ...row, provider_is_test: row.provider?.is_test ?? false }));

  const providers = ((providersResult.data ?? []) as unknown as Array<
    Omit<ProviderRow, "is_test" | "service_category_ids"> & {
      profile: { is_test: boolean } | null;
      provider_services: { category_id: string }[];
    }
  >).map((row) => ({
    ...row,
    is_test: row.profile?.is_test ?? false,
    service_category_ids: row.provider_services.map((s) => s.category_id),
  }));

  const reports = (reportsResult.data ?? []) as unknown as ReportRow[];
  const waitlist = (waitlistResult.data ?? []) as unknown as Array<{
    email: string;
    postcode: string;
    district: string | null;
    service: string | null;
    created_at: string;
  }>;
  const categories = (categoriesResult.data ?? []) as unknown as Array<{
    id: string;
    name: string;
    parent_id: string | null;
  }>;
  const districts = (districtsResult.data ?? []) as unknown as Array<{
    postcode_district: string;
    area_name: string;
  }>;

  // ---------------------------------------------------------------------
  // Test records are taken out before anything is counted.
  // ---------------------------------------------------------------------

  const testJobIds = new Set(
    jobs.filter((job) => job.customer_is_test).map((job) => job.id),
  );
  const testProviderIds = new Set(
    providers.filter((provider) => provider.is_test).map((provider) => provider.user_id),
  );

  const liveJobs = jobs.filter((job) => !job.customer_is_test);
  const liveOffers = offers.filter(
    (offer) => !offer.provider_is_test && !testJobIds.has(offer.job_id),
  );
  const liveProviders = providers.filter((provider) => !provider.is_test);
  const liveReports = reports.filter(
    (report) => !testJobIds.has(report.target_id) && !testProviderIds.has(report.target_id),
  );

  const excluded: ExcludedTestRecords = {
    jobs: jobs.length - liveJobs.length,
    providers: providers.length - liveProviders.length,
    offers: offers.length - liveOffers.length,
    waitlist: waitlist.filter((row) => row.email.toLowerCase().includes("wt.")).length,
  };

  // ---------------------------------------------------------------------
  // Live queues. These are counted right now, never over a period.
  // ---------------------------------------------------------------------

  const pendingApplications = liveProviders.filter(
    (provider) => provider.status === "pending",
  );

  const providerItems: AttentionItem[] = pendingApplications.map((provider) => {
    const ageDays = daysBetween(provider.created_at, now);
    return {
      id: provider.user_id,
      title: `Application from ${provider.display_name}`,
      detail: `Submitted ${ageDays === 0 ? "today" : `${ageDays} day${ageDays === 1 ? "" : "s"} ago`}`,
      ageDays,
      overdue: ageDays > reviewTarget,
      href: `/admin/providers/${provider.user_id}`,
      queueHref: "/admin/providers?status=pending",
      kind: "provider",
    };
  });

  providerItems.sort((a, b) => b.ageDays - a.ageDays);

  const openReports = liveReports.filter((report) => report.status === "open");
  const unansweredOpenJobs = liveJobs.filter(
    (job) =>
      (job.status === "open" || job.status === "receiving_offers") &&
      !liveOffers.some((offer) => offer.job_id === job.id),
  );

  // A job waiting a long time for an offer is urgent, but it is not overdue
  // against the provider review target, which is about reviewing
  // applications. The customer side uses its own threshold.
  const unansweredThresholdDays = 7;

  const customerItems: AttentionItem[] = [
    ...openReports.map((report) => {
      const ageDays = daysBetween(report.created_at, now);
      return {
        id: report.id,
        title: `${auditEntityLabel(report.target_type)} report`,
        detail: `${report.reason} — raised ${ageDays === 0 ? "today" : `${ageDays} day${ageDays === 1 ? "" : "s"} ago`}`,
        ageDays,
        overdue: ageDays > unansweredThresholdDays,
        // A direct route to the record the report is about, so the admin can
        // open the thing that was complained about rather than go and find it
        // in a list.
        href:
          report.target_type === "job"
            ? `/jobs/${report.target_id}`
            : report.target_type === "provider"
              ? `/admin/providers/${report.target_id}`
              : "/admin/reports",
        queueHref: "/admin/reports",
        kind: "report" as const,
      };
    }),
    ...unansweredOpenJobs.map((job) => {
      const ageDays = daysBetween(job.created_at, now);
      return {
        id: job.id,
        title: `“${job.title}” has no offer`,
        detail: `Posted ${ageDays === 0 ? "today" : `${ageDays} day${ageDays === 1 ? "" : "s"} ago`} in ${job.postcode_district}`,
        ageDays,
        overdue: ageDays > unansweredThresholdDays,
        // Straight to the job. A search for the title was the old link, and
        // it was a weaker route: a title is not a key, so it could land on
        // the wrong job or on several of them.
        href: `/jobs/${job.id}`,
        queueHref: "/admin/jobs?no_offers=1",
        kind: "customer" as const,
      };
    }),
  ];

  customerItems.sort((a, b) => b.ageDays - a.ageDays);

  // ---------------------------------------------------------------------
  // The state of the marketplace right now.
  //
  // These are the figures for the "Open now" scope: what is still open,
  // what is waiting on the admin, and how much of it has been waiting too
  // long. They are counted right now and never over a period, so they are
  // never mixed with the performance figures.
  // ---------------------------------------------------------------------

  const liveOpenJobs = liveJobs.filter(
    (job) => job.status === "open" || job.status === "receiving_offers",
  );

  const openNow: OpenNowSummary = {
    openJobs: liveOpenJobs.length,
    openJobsWithoutOffer: unansweredOpenJobs.length,
    pendingApplications: pendingApplications.length,
    openReports: openReports.length,
    overdueApplications: providerItems.filter((item) => item.overdue).length,
    overdueJobs: customerItems.filter(
      (item) => item.kind === "customer" && item.overdue,
    ).length,
    overdueReports: customerItems.filter(
      (item) => item.kind === "report" && item.overdue,
    ).length,
    totalJobs: liveJobs.length,
    totalProviders: liveProviders.length,
    totalReports: liveReports.length,
  };

  // ---------------------------------------------------------------------
  // Performance over the chosen period.
  // ---------------------------------------------------------------------

  const periodJobs = window.openOnly
    ? liveJobs.filter(
        (job) => job.status === "open" || job.status === "receiving_offers",
      )
    : periodStart
      ? liveJobs.filter((job) => job.created_at >= periodStart)
      : liveJobs;

  const periodJobIds = new Set(periodJobs.map((job) => job.id));

  const offersByJob = new Map<string, OfferRow[]>();
  for (const offer of liveOffers) {
    const list = offersByJob.get(offer.job_id) ?? [];
    list.push(offer);
    offersByJob.set(offer.job_id, list);
  }

  const jobsWithOffer = periodJobs.filter((job) => {
    const list = offersByJob.get(job.id) ?? [];
    return list.length > 0;
  });

  const firstOfferHours: number[] = [];
  for (const job of periodJobs) {
    const list = offersByJob.get(job.id) ?? [];
    if (list.length === 0) continue;
    const earliest = list.reduce((best: OfferRow, offer: OfferRow) =>
      offer.created_at < best.created_at ? offer : best,
    );
    firstOfferHours.push(hoursBetween(job.created_at, earliest.created_at));
  }

  const funnel: OfferFunnel = {
    jobsPosted: periodJobs.length,
    jobsWithOffer: jobsWithOffer.length,
    jobsWithoutOffer: periodJobs.length - jobsWithOffer.length,
    offerRate: percent(jobsWithOffer.length, periodJobs.length),
    totalOffers: liveOffers.filter((offer) => periodJobIds.has(offer.job_id)).length,
    medianHoursToFirstOffer:
      firstOfferHours.length === 0
        ? null
        : Math.round(median(firstOfferHours)! * 10) / 10,
    openJobsWithNoOffer: unansweredOpenJobs.length,
  };

  const outcomeCounts: Record<JobOutcome, number> = {
    completed: 0,
    matched: 0,
    cancelled: 0,
    closed_no_match: 0,
    removed: 0,
    open: 0,
  };

  for (const job of periodJobs) {
    outcomeCounts[outcomeOf(job)] += 1;
  }

  const outcomes: OutcomeBreakdown = {
    counts: outcomeCounts,
    closedTotal:
      outcomeCounts.completed +
      outcomeCounts.matched +
      outcomeCounts.cancelled +
      outcomeCounts.closed_no_match,
  };

  // ---------------------------------------------------------------------
  // Coverage: where the demand is and where the supply is.
  // ---------------------------------------------------------------------

  const recentCutoff = new Date(now - 30 * DAY_MS).toISOString();
  const recentlyActive = new Set(
    liveOffers
      .filter((offer) => offer.created_at >= recentCutoff)
      .map((offer) => offer.provider_id),
  );

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const parentOf = new Map(categories.map((c) => [c.id, c.parent_id]));
  const districtName = new Map(
    districts.map((d) => [d.postcode_district, d.area_name]),
  );

  // A child category rolls up into its parent, so "woodwork" demand sits
  // with "furniture repair" supply.
  const topLevelOf = (categoryId: string) => {
    const parent = parentOf.get(categoryId);
    return parent ?? categoryId;
  };

  const byCategory = new Map<string, CoverageRow>();
  const byDistrict = new Map<string, CoverageRow>();

  const ensure = (map: Map<string, CoverageRow>, key: string, name: string) => {
    const existing = map.get(key);
    if (existing) return existing;
    const created: CoverageRow = {
      key,
      name,
      jobsPosted: 0,
      openJobsWithoutOffer: 0,
      approvedProviders: 0,
      activeProviders: 0,
    };
    map.set(key, created);
    return created;
  };

  for (const job of periodJobs) {
    const offered = (offersByJob.get(job.id) ?? []).length > 0;
    // Only an open job with no offer is still waiting for help. A closed
    // job without an offer has already finished, one way or the other.
    const stillWaiting =
      !offered && (job.status === "open" || job.status === "receiving_offers");

    const category = ensure(
      byCategory,
      topLevelOf(job.category_id),
      categoryName.get(topLevelOf(job.category_id)) ?? "Other",
    );
    category.jobsPosted += 1;
    if (stillWaiting) category.openJobsWithoutOffer += 1;

    const district = ensure(
      byDistrict,
      job.postcode_district,
      districtName.get(job.postcode_district) ?? job.postcode_district,
    );
    district.jobsPosted += 1;
    if (stillWaiting) district.openJobsWithoutOffer += 1;
  }

  for (const provider of liveProviders) {
    if (provider.status !== "approved") continue;

    const seenCategories = new Set<string>();
    for (const categoryId of provider.service_category_ids) {
      const top = topLevelOf(categoryId);
      if (seenCategories.has(top)) continue;
      seenCategories.add(top);
      const row = ensure(
        byCategory,
        top,
        categoryName.get(top) ?? "Other",
      );
      row.approvedProviders += 1;
      if (recentlyActive.has(provider.user_id)) row.activeProviders += 1;
    }

    for (const district of provider.service_districts) {
      const row = ensure(
        byDistrict,
        district,
        districtName.get(district) ?? district,
      );
      row.approvedProviders += 1;
      if (recentlyActive.has(provider.user_id)) row.activeProviders += 1;
    }
  }

  const coverage: CoverageBreakdown = {
    byCategory: [...byCategory.values()].sort(
      (a, b) => b.jobsPosted - a.jobsPosted,
    ),
    byDistrict: [...byDistrict.values()].sort(
      (a, b) => b.jobsPosted - a.jobsPosted,
    ),
    recentWindowLabel: "sent an offer in the last 30 days",
    scopeLabel: window.openOnly ? "open right now" : window.label.toLowerCase(),
  };

  // ---------------------------------------------------------------------
  // Waitlist: where we might expand next.
  // ---------------------------------------------------------------------

  const waitlistDistrict = new Map<string, number>();
  const waitlistService = new Map<string, number>();
  let capturesService = false;

  for (const row of waitlist) {
    const district = (row.district ?? row.postcode ?? "").trim();
    const key = district ? district.toUpperCase() : "Not given";
    waitlistDistrict.set(key, (waitlistDistrict.get(key) ?? 0) + 1);

    if (row.service && row.service.trim()) {
      capturesService = true;
      const service = row.service.trim();
      waitlistService.set(service, (waitlistService.get(service) ?? 0) + 1);
    }
  }

  const waitlistSummary: WaitlistSummary = {
    total: waitlist.length,
    byDistrict: [...waitlistDistrict.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    byService: [...waitlistService.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    capturesService,
  };

  return {
    attention: {
      provider: {
        title: "Provider applications awaiting review",
        description: `Applications are reviewed within ${reviewTarget} working days. Anything older is flagged.`,
        items: providerItems,
        emptyMessage: "No applications awaiting review.",
        href: "/admin/providers?status=pending",
      },
      customer: {
        title: "Customers waiting for help",
        description:
          "Open jobs nobody has offered on, and reports that need a reply. Anything waiting more than a week is flagged.",
        items: customerItems,
        emptyMessage: "Nothing waiting. Every open job has an offer.",
        href: "/admin/jobs?no_offers=1",
      },
    },
    funnel,
    outcomes,
    coverage,
    waitlist: waitlistSummary,
    excluded,
    window,
    openNow,
    errors,
  };
}

function emptyReporting(window: PerformanceWindow): PilotReporting {
  return {
    attention: {
      provider: {
        title: "Provider applications awaiting review",
        description: "Applications are reviewed within 2 working days.",
        items: [],
        emptyMessage: "No applications awaiting review.",
        href: "/admin/providers?status=pending",
      },
      customer: {
        title: "Customers waiting for help",
        description: "Open jobs nobody has offered on, and reports that need a reply.",
        items: [],
        emptyMessage: "Nothing waiting.",
        href: "/admin/jobs",
      },
    },
    funnel: {
      jobsPosted: 0,
      jobsWithOffer: 0,
      jobsWithoutOffer: 0,
      offerRate: null,
      totalOffers: 0,
      medianHoursToFirstOffer: null,
      openJobsWithNoOffer: 0,
    },
    outcomes: {
      counts: {
        completed: 0,
        matched: 0,
        cancelled: 0,
        closed_no_match: 0,
        removed: 0,
        open: 0,
      },
      closedTotal: 0,
    },
    coverage: {
      byCategory: [],
      byDistrict: [],
      recentWindowLabel: "sent an offer in the last 30 days",
      scopeLabel: window.openOnly ? "open right now" : window.label.toLowerCase(),
    },
    waitlist: {
      total: 0,
      byDistrict: [],
      byService: [],
      capturesService: false,
    },
    excluded: { jobs: 0, providers: 0, offers: 0, waitlist: 0 },
    window,
    openNow: {
      openJobs: 0,
      openJobsWithoutOffer: 0,
      pendingApplications: 0,
      openReports: 0,
      overdueApplications: 0,
      overdueJobs: 0,
      overdueReports: 0,
      totalJobs: 0,
      totalProviders: 0,
      totalReports: 0,
    },
    errors: [],
  };
}
