import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/permissions";
import { getAdminReports } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/mend/status-badge";
import { Button } from "@/components/ui/button";
import { resolveReport } from "@/lib/actions/admin";
import { DashAlert } from "@/components/dash/dash-alert";
import { DataState } from "@/components/dash/data-state";
import { SearchBox } from "@/components/dash/search-box";
import { normaliseQuery } from "@/lib/search";

export const metadata: Metadata = { title: "Admin reports" };

type SearchParams = Promise<{ q?: string; ok?: string; error?: string }>;

async function ReportsContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await requireAdmin();
  const query = normaliseQuery(params.q);
  const { data: reports, error: reportsError } = await getAdminReports(query);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Reports</h1>
          <p className="mt-2 text-muted">
            Reports raised by customers and providers. Mark them reviewed or dismissed once handled.
          </p>
        </div>
        <div className="w-full sm:w-auto">
          <SearchBox
            action="/admin/reports"
            query={query}
            label="Search reports by type, status or reason"
            placeholder="Type, status or reason"
            resultCount={reports.length}
            noun="report"
          />
        </div>
      </div>

      {params.ok ? <DashAlert tone="success">{params.ok}</DashAlert> : null}
      {params.error ? <DashAlert tone="danger">{params.error}</DashAlert> : null}

      <DataState
        error={reportsError}
        title="Reports could not be loaded"
        description="The report list could not be read from the database. Nothing here has been counted as empty."
        retryHref="/admin/reports"
      >
        {reports.length > 0 ? (
          <div className="mt-6 space-y-4">
            {reports.map((report) => {
              const targetHref =
                report.target_type === "job"
                  ? `/jobs/${report.target_id}`
                  : `/providers/${report.target_id}`;
              const ageDays = report.age_days;
              const priorityTone =
                report.priority === "high"
                  ? "bg-danger-bg text-danger-fg"
                  : report.priority === "low"
                    ? "bg-slate-100 text-muted"
                    : "bg-warning-bg text-warning-fg";

              return (
                <article
                  key={report.id}
                  className="rounded-surface border border-line bg-surface p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="capitalize">{report.target_type} report</h2>
                        <StatusBadge kind="report" status={report.status} />
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${priorityTone}`}
                        >
                          {report.priority} priority
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {formatDate(report.created_at)} ·{" "}
                        {ageDays === 0
                          ? "raised today"
                          : `raised ${ageDays} day${ageDays === 1 ? "" : "s"} ago`}
                        {report.assigned_to ? (
                          <>
                            {" · handled by "}
                            <span className="font-bold text-foreground">
                              {report.assignee_name ?? "another admin"}
                            </span>
                          </>
                        ) : (
                          " · not yet assigned"
                        )}
                        {" · "}
                        <Link
                          href={targetHref}
                          className="font-bold text-primary underline underline-offset-4"
                        >
                          Open reported {report.target_type}
                        </Link>
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-line text-sm leading-6">
                    {report.reason}
                  </p>

                  {report.status === "open" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <form action={resolveReport}>
                        <input type="hidden" name="id" value={report.id} />
                        <input type="hidden" name="status" value="reviewed" />
                        <Button type="submit" className="min-h-10 px-4 text-sm">
                          Mark reviewed
                        </Button>
                      </form>
                      <form action={resolveReport}>
                        <input type="hidden" name="id" value={report.id} />
                        <input type="hidden" name="status" value="dismissed" />
                        <Button
                          type="submit"
                          variant="secondary"
                          className="min-h-10 px-4 text-sm"
                        >
                          Dismiss
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-8 rounded-surface border border-line bg-surface p-5 text-muted">
            {query
              ? `No reports match “${query}”.`
              : "No reports have been raised."}
          </p>
        )}
      </DataState>
    </div>
  );
}

export default function AdminReportsPage({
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
        </div>
      }
    >
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
