import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/permissions";
import { getAdminProviders } from "@/lib/data/admin";
import { getCategories } from "@/lib/data/categories";
import { getSiteSetting } from "@/lib/data/settings";
import { StatusBadge } from "@/components/mend/status-badge";
import { Button } from "@/components/ui/button";
import { DashAlert } from "@/components/dash/dash-alert";
import { DataState } from "@/components/dash/data-state";
import { ExportLink } from "@/components/dash/export-menu";
import { SearchBox } from "@/components/dash/search-box";
import { normaliseQuery } from "@/lib/search";

export const metadata: Metadata = { title: "Admin providers" };

type SearchParams = Promise<{
  status?: string;
  category?: string;
  q?: string;
  ok?: string;
  error?: string;
}>;

const filters = [
  { value: "", label: "All" },
  { value: "pending", label: "Waiting for review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Not approved" },
  { value: "suspended", label: "Suspended" },
];

async function ProvidersContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await requireAdmin();
  const status = params.status ?? "";
  const category = params.category ?? "";
  const query = normaliseQuery(params.q);
  const [categories, reviewTurnaround] = await Promise.all([
    getCategories(true),
    getSiteSetting("review_turnaround", "2 working days"),
  ]);

  // The queue flags anything past the published review target. The number is
  // read from the same copy the site shows, so the two cannot disagree.
  const targetMatch = /(\d+)\s*working day/i.exec(reviewTurnaround);
  const reviewTargetDays = targetMatch ? Number(targetMatch[1]) : 2;

  const { data: providers, error: providersError } = await getAdminProviders(
    status || undefined,
    category || undefined,
    query,
    reviewTargetDays,
  );

  const filterHref = (nextStatus: string) => {
    const search = new URLSearchParams();
    if (nextStatus) search.set("status", nextStatus);
    if (category) search.set("category", category);
    if (query) search.set("q", query);
    const queryString = search.toString();
    return queryString ? `/admin/providers?${queryString}` : "/admin/providers";
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Providers</h1>
          <p className="mt-2 text-muted">
            Review applications, approve good profiles, and keep the marketplace trustworthy.
          </p>
        </div>
        <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
          <SearchBox
            action="/admin/providers"
            query={query}
            label="Search providers by name, service or area"
            placeholder="Name, service or area"
            hidden={{ status, category }}
            resultCount={providers.length}
            noun="provider"
          />
        </div>
      </div>

      {params.ok ? <DashAlert tone="success">{params.ok}</DashAlert> : null}
      {params.error ? <DashAlert tone="danger">{params.error}</DashAlert> : null}

      <nav aria-label="Filter providers" className="dash-pills mt-6">
        {filters.map((filter) => {
          const active = status === filter.value;
          return (
            <Link
              key={filter.label}
              href={filterHref(filter.value)}
              aria-current={active ? "page" : undefined}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      <form
        method="get"
        className="mt-4 flex flex-wrap items-end gap-3"
        aria-label="Filter providers by service"
      >
        {status ? <input type="hidden" name="status" value={status} /> : null}
        {query ? <input type="hidden" name="q" value={query} /> : null}
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-bold text-ink"
          >
            Service
          </label>
          <select
            id="category"
            name="category"
            defaultValue={category}
            className="mt-1 block min-h-11 rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">All services</option>
            {categories.map((option) => (
              <option key={option.id} value={option.id}>
                {option.parent_id ? "— " : ""}
                {option.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Apply filter
        </Button>
        {category ? (
          <Link
            href={filterHref(status)}
            className="inline-flex min-h-11 items-center text-sm font-bold text-primary underline underline-offset-4"
          >
            Clear service filter
          </Link>
        ) : null}
      </form>

      <DataState
        error={providersError}
        title="Providers could not be loaded"
        description="The provider list could not be read from the database. Nothing here has been counted as empty."
        retryHref="/admin/providers"
      >
        {providers.length > 0 ? (
          <div className="mt-6 space-y-4">
            {providers.map((provider) => {
              const ageDays = provider.waiting_days;
              const overdue = provider.is_overdue;

              return (
              <article
                key={provider.user_id}
                className={`rounded-surface border bg-surface p-5 ${
                  overdue ? "border-danger" : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/admin/providers/${provider.user_id}`}
                      className="text-xl font-bold text-primary underline underline-offset-4"
                    >
                      {provider.display_name}
                    </Link>
                    <p className="mt-1 text-sm text-muted">
                      {provider.profiles?.full_name ?? "No account name"} ·{" "}
                      {provider.provider_type.replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge kind="provider" status={provider.status} />
                    {provider.status === "pending" ? (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          overdue
                            ? "bg-danger-bg text-danger-fg"
                            : "bg-slate-100 text-muted"
                        }`}
                      >
                        {ageDays === 0
                          ? "Submitted today"
                          : `Submitted ${ageDays} day${ageDays === 1 ? "" : "s"} ago`}
                        {overdue ? " · Overdue" : ""}
                      </span>
                    ) : null}
                  </div>
                </div>
                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-bold">Pilot areas</dt>
                    <dd className="text-muted">
                      {provider.service_districts.join(", ") || "None selected"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold">Services</dt>
                    <dd className="text-muted">
                      {provider.provider_services
                        .map((service) => service.service_categories?.name)
                        .filter(Boolean)
                        .join(", ") || "None selected"}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={`/admin/providers/${provider.user_id}`}
                  className="mt-4 inline-block text-sm font-bold text-primary underline underline-offset-4"
                >
                  Open application
                </Link>
              </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-8 rounded-surface border border-line bg-surface p-5 text-muted">
            {query
              ? `No providers match “${query}”.`
              : status === "pending"
                ? "No applications awaiting review."
                : status
                  ? "No providers match this filter."
                  : "No providers yet."}
          </p>
        )}
      </DataState>

      <section className="mt-8">
        <h2>Export providers</h2>
        <p className="mt-1 text-sm text-muted">
          The download always contains every provider, not just the ones
          currently filtered. Every download is recorded in the audit history.
        </p>
        <div className="mt-4">
          <ExportLink
            href="/api/admin/export/providers"
            label="All providers"
            what="Every provider on the marketplace, whatever status they are in."
            fields="id, trading name, account name, status, provider type, pilot areas, services, date joined"
          />
        </div>
      </section>
    </div>
  );
}

export default function AdminProvidersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-40 rounded-surface bg-slate-100" />
          <div className="h-40 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <ProvidersContent searchParams={searchParams} />
    </Suspense>
  );
}
