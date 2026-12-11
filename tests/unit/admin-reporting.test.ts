import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The pilot reporting figures.
 *
 * The dataset below is deliberately small and exact, so every number in the
 * test can be checked by hand.
 *
 * Jobs:
 *   j1  open,      one offer            -> received an offer
 *   j2  open,      no offer             -> unanswered
 *   j3  open,      two offers           -> received an offer
 *   j4  closed,    accepted + completed -> matched and completed
 *   j5  closed,    accepted, no complete-> matched, not completed
 *   j6  closed,    no offer             -> closed with no match
 *   j7  closed,    cancelled            -> cancelled
 *   j8  removed                           -> removed by an admin
 *
 * j9 belongs to a test customer, so it must not appear anywhere.
 */

const now = Date.now();
const day = 24 * 60 * 60 * 1000;
const iso = (daysAgo: number) => new Date(now - daysAgo * day).toISOString();

const customerId = "c0000000-0000-4000-8000-000000000001";
const testCustomerId = "c0000000-0000-4000-8000-000000000009";
const providerId = "a0000000-0000-4000-8000-000000000001";

const jobs = [
  { id: "j1", customer_id: customerId, category_id: "cat1", title: "One offer", status: "receiving_offers", postcode_district: "G12", created_at: iso(10), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j2", customer_id: customerId, category_id: "cat1", title: "No offer", status: "open", postcode_district: "G12", created_at: iso(9), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j3", customer_id: customerId, category_id: "cat2", title: "Two offers", status: "receiving_offers", postcode_district: "G11", created_at: iso(8), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j4", customer_id: customerId, category_id: "cat1", title: "Completed", status: "closed", postcode_district: "G12", created_at: iso(20), completed_at: iso(5), cancelled_at: null, accepted_offer_id: "o4", removed_at: null, customer: { is_test: false } },
  { id: "j5", customer_id: customerId, category_id: "cat1", title: "Matched", status: "closed", postcode_district: "G12", created_at: iso(18), completed_at: null, cancelled_at: null, accepted_offer_id: "o5", removed_at: null, customer: { is_test: false } },
  { id: "j6", customer_id: customerId, category_id: "cat2", title: "Closed no match", status: "closed", postcode_district: "G11", created_at: iso(16), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j7", customer_id: customerId, category_id: "cat2", title: "Cancelled", status: "closed", postcode_district: "G11", created_at: iso(15), completed_at: null, cancelled_at: iso(14), accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j8", customer_id: customerId, category_id: "cat1", title: "Removed", status: "removed", postcode_district: "G12", created_at: iso(12), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: iso(11), customer: { is_test: false } },
  { id: "j10", customer_id: customerId, category_id: "cat2", title: "Recent job", status: "open", postcode_district: "G11", created_at: iso(3), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: false } },
  { id: "j9", customer_id: testCustomerId, category_id: "cat1", title: "Test job", status: "open", postcode_district: "G12", created_at: iso(2), completed_at: null, cancelled_at: null, accepted_offer_id: null, removed_at: null, customer: { is_test: true } },
];

const offers = [
  { id: "o1", job_id: "j1", provider_id: providerId, created_at: iso(9), provider: { is_test: false } },
  { id: "o2", job_id: "j3", provider_id: providerId, created_at: iso(7), provider: { is_test: false } },
  { id: "o3", job_id: "j3", provider_id: providerId, created_at: iso(6), provider: { is_test: false } },
  { id: "o4", job_id: "j4", provider_id: providerId, created_at: iso(19), provider: { is_test: false } },
  { id: "o5", job_id: "j5", provider_id: providerId, created_at: iso(17), provider: { is_test: false } },
  { id: "o7", job_id: "j10", provider_id: providerId, created_at: iso(2), provider: { is_test: false } },
  { id: "o6", job_id: "j9", provider_id: providerId, created_at: iso(1), provider: { is_test: false } },
];

const providers = [
  { user_id: providerId, display_name: "Active Provider", status: "approved", created_at: iso(60), service_districts: ["G12"], profile: { is_test: false }, provider_services: [{ category_id: "cat1" }] },
  { user_id: "p2", display_name: "Second Provider", status: "approved", created_at: iso(40), service_districts: ["G11"], profile: { is_test: false }, provider_services: [{ category_id: "cat2" }] },
  { user_id: "p3", display_name: "Waiting Provider", status: "pending", created_at: iso(9), service_districts: ["G12"], profile: { is_test: false }, provider_services: [{ category_id: "cat1" }] },
];

const reports = [
  { id: "r1", target_type: "job", target_id: "j2", reason: "Provider did not turn up", status: "open", priority: "high", created_at: iso(3), assigned_to: null, assignee: null },
];

const waitlist = [
  { email: "a@example.test", postcode: "G1 1AA", district: "G1", service: "Cleaning", created_at: iso(4) },
  { email: "b@example.test", postcode: "G2 2AA", district: "G2", service: null, created_at: iso(6) },
];

const categories = [
  { id: "cat1", name: "Furniture repair", parent_id: null },
  { id: "cat1a", name: "Upholstery", parent_id: "cat1" },
  { id: "cat2", name: "Cleaning", parent_id: null },
];

const districts = [
  { postcode_district: "G12", area_name: "Hillhead" },
  { postcode_district: "G11", area_name: "Partick" },
];

function makeQuery(data: unknown) {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  for (const method of ["select", "eq", "in", "gte", "lte", "order", "limit", "not", "is"]) {
    builder[method] = () => chain();
  }
  builder.maybeSingle = async () => ({ data: null, error: null });
  builder.single = async () => ({ data: null, error: null });
  builder.then = (resolve: (value: unknown) => unknown) =>
    Promise.resolve(resolve({ data, error: null }));
  return builder;
}

const tables: Record<string, unknown> = {
  job_requests: jobs,
  provider_offers: offers,
  provider_profiles: providers,
  reports,
  interest_signups: waitlist,
  service_categories: categories,
  locations: districts,
  site_settings: [{ key: "review_turnaround", value: "2 working days" }],
};

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async () => ({
    from: (table: string) => makeQuery(tables[table]),
  }),
}));

vi.mock("@/lib/env", () => ({
  isSupabaseConfigured: () => true,
  getPublicEnv: () => ({ siteUrl: "http://localhost:3000" }),
  getServerEnv: () => ({ supportEmail: "", adminEmail: "admin@example.test" }),
}));

const { getPilotReporting } = await import("@/lib/data/admin-reporting");

describe("getPilotReporting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("counts the offer funnel and gives the percentage with the numbers behind it", async () => {
    const reporting = await getPilotReporting("all");

    // Nine live jobs. j9 belongs to a test customer and is excluded.
    expect(reporting.funnel.jobsPosted).toBe(9);

    // j1, j3, j4, j5 and j10 received an offer. j2, j6, j7 and j8 did not.
    expect(reporting.funnel.jobsWithOffer).toBe(5);
    expect(reporting.funnel.jobsWithoutOffer).toBe(4);
    expect(reporting.funnel.offerRate).toBe(56);

    // Six offers were sent on live jobs. j3 alone received two, so the
    // offer count and the job count are deliberately different figures.
    expect(reporting.funnel.totalOffers).toBe(6);
  });

  it("leaves a job that received two offers counted once", async () => {
    const reporting = await getPilotReporting("all");

    const funnel = reporting.funnel;
    expect(funnel.jobsWithOffer).toBeLessThan(funnel.totalOffers);
  });

  it("measures the median time to the first offer", async () => {
    const reporting = await getPilotReporting("all");

    // The first offers came 24h, 48h, 24h, 24h and 24h after the job was
    // posted, so the median is 24 hours.
    expect(reporting.funnel.medianHoursToFirstOffer).toBe(24);
  });

  it("splits closed jobs into the outcomes the admin asked for", async () => {
    const reporting = await getPilotReporting("all");
    const counts = reporting.outcomes.counts;

    expect(counts.completed).toBe(1);
    expect(counts.matched).toBe(1);
    expect(counts.cancelled).toBe(1);
    expect(counts.closed_no_match).toBe(1);
    expect(counts.removed).toBe(1);
    expect(counts.open).toBe(4);

    // Four jobs reached a closed state: one completed, one matched, one
    // cancelled and one closed with no match.
    expect(reporting.outcomes.closedTotal).toBe(4);
  });

  it("excludes test records from every figure", async () => {
    const reporting = await getPilotReporting("all");

    expect(reporting.excluded.jobs).toBe(1);
    expect(reporting.excluded.offers).toBe(1);

    const titles = reporting.attention.customer.items.map((item) => item.title);
    expect(titles.join(" ")).not.toContain("Test job");
  });

  it("counts a job with no offer as something that needs attention", async () => {
    const reporting = await getPilotReporting("all");

    const unanswered = reporting.attention.customer.items.filter((item) =>
      item.title.includes("has no offer"),
    );
    expect(unanswered).toHaveLength(1);
    expect(unanswered[0].title).toContain("No offer");
    expect(unanswered[0].kind).toBe("customer");
  });

  it("flags a provider application that is past the review target", async () => {
    const reporting = await getPilotReporting("all");

    const pending = reporting.attention.provider.items;
    expect(pending).toHaveLength(1);
    expect(pending[0].title).toContain("Waiting Provider");
    // The application is nine days old against a two day target.
    expect(pending[0].ageDays).toBeGreaterThanOrEqual(9);
    expect(pending[0].overdue).toBe(true);
  });

  it("breaks coverage down by service and by district", async () => {
    const reporting = await getPilotReporting("all");

    const furniture = reporting.coverage.byCategory.find(
      (row) => row.name === "Furniture repair",
    );
    expect(furniture?.jobsPosted).toBe(5);
    // j2 is the only furniture job still waiting for an offer.
    expect(furniture?.openJobsWithoutOffer).toBe(1);
    expect(furniture?.approvedProviders).toBe(1);
    expect(furniture?.activeProviders).toBe(1);

    const cleaning = reporting.coverage.byCategory.find(
      (row) => row.name === "Cleaning",
    );
    expect(cleaning?.jobsPosted).toBe(4);
    // j6 and j7 closed with no offer, so they are not waiting any more.
    expect(cleaning?.openJobsWithoutOffer).toBe(0);
    expect(cleaning?.approvedProviders).toBe(1);
    // The second provider has never sent an offer.
    expect(cleaning?.activeProviders).toBe(0);

    const hillhead = reporting.coverage.byDistrict.find(
      (row) => row.name === "Hillhead",
    );
    expect(hillhead?.jobsPosted).toBe(5);
    expect(hillhead?.openJobsWithoutOffer).toBe(1);
    expect(hillhead?.approvedProviders).toBe(1);
  });

  it("rolls a child service up into its parent", async () => {
    const reporting = await getPilotReporting("all");
    const names = reporting.coverage.byCategory.map((row) => row.name);

    expect(names).toContain("Furniture repair");
    expect(names).toContain("Cleaning");
  });

  it("reports the waitlist by area and by service", async () => {
    const reporting = await getPilotReporting("all");

    expect(reporting.waitlist.total).toBe(2);
    expect(reporting.waitlist.byDistrict).toEqual([
      { name: "G1", count: 1 },
      { name: "G2", count: 1 },
    ]);
    expect(reporting.waitlist.capturesService).toBe(true);
    expect(reporting.waitlist.byService).toEqual([{ name: "Cleaning", count: 1 }]);
  });

  it("only counts jobs inside the chosen period", async () => {
    const reporting = await getPilotReporting("7");

    // j10 is three days old. j9 is two days old but is a test record, so
    // it is excluded. Every other job is older than seven days.
    expect(reporting.funnel.jobsPosted).toBe(1);
    expect(reporting.funnel.jobsWithOffer).toBe(1);
    expect(reporting.funnel.jobsWithoutOffer).toBe(0);
    expect(reporting.funnel.offerRate).toBe(100);
  });

  it("keeps the live queue live whatever period is chosen", async () => {
    const reporting = await getPilotReporting("7");

    // The provider application is nine days old, but it is still waiting.
    expect(reporting.attention.provider.items).toHaveLength(1);
  });
});
