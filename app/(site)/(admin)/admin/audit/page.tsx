import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Download, History } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getAuditEntries, getExportDownloads } from "@/lib/data/audit";
import {
  auditActionLabel,
  auditDetails,
  auditEntityHref,
  auditEntityLabel,
} from "@/lib/audit-labels";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { DataState } from "@/components/dash/data-state";
import { DashAlert } from "@/components/dash/dash-alert";

export const metadata: Metadata = { title: "Admin audit history" };

type SearchParams = Promise<{
  q?: string;
  action?: string;
  actor?: string;
  since?: string;
  page?: string;
  downloads_page?: string;
}>;

const PAGE_SIZE = 50;

/**
 * A page of results, with the links to move between them.
 *
 * The trail used to stop at 200 entries with no indication that there was
 * more, and there was no way to search it, narrow it by action or by
 * person, or pick a date. Both of those made the trail much weaker than
 * the record it keeps.
 */
function Pagination({
  page,
  pageCount,
  total,
  noun,
  makeHref,
}: {
  page: number;
  pageCount: number;
  total: number;
  noun: string;
  makeHref: (page: number) => string;
}) {
  if (pageCount <= 1) {
    return (
      <p className="mt-3 text-sm text-muted">
        {total} {noun}
        {total === 1 ? "" : "s"}
        {total > 0 ? ` — showing all ${total}` : ""}.
      </p>
    );
  }

  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        Showing {first}–{last} of {total} {noun}
        {total === 1 ? "" : "s"}.
      </p>
      <nav aria-label="Pages" className="dash-pills">
        {page > 1 ? (
          <Link href={makeHref(page - 1)} aria-label="Previous page">
            Previous
          </Link>
        ) : null}
        <span className="px-3 text-xs font-bold">
          Page {page} of {pageCount}
        </span>
        {page < pageCount ? (
          <Link href={makeHref(page + 1)} aria-label="Next page">
            Next
          </Link>
        ) : null}
      </nav>
    </div>
  );
}

async function AuditContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  await requireAdmin();

  const search = params.q ?? "";
  const action = params.action ?? "";
  const actorId = params.actor ?? "";
  const since = params.since ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const downloadsPage = Math.max(1, Number(params.downloads_page ?? "1") || 1);

  const { data: audit, error: auditError } = await getAuditEntries({
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    filters: {
      search: search || undefined,
      action: action || undefined,
      actorId: actorId || undefined,
      since: since || undefined,
    },
  });

  const { data: downloads, error: downloadsError } = await getExportDownloads({
    limit: PAGE_SIZE,
    offset: (downloadsPage - 1) * PAGE_SIZE,
  });

  const entries = audit.entries;
  const total = audit.total;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const downloadsTotal = downloads.total;
  const downloadsPageCount = Math.max(1, Math.ceil(downloadsTotal / PAGE_SIZE));

  // The filters have to survive the paging links and the export link, so
  // they are carried in the query string rather than being rebuilt by hand
  // in four places.
  const keptParams = new URLSearchParams();
  if (search) keptParams.set("q", search);
  if (action) keptParams.set("action", action);
  if (actorId) keptParams.set("actor", actorId);
  if (since) keptParams.set("since", since);
  const kept = keptParams.toString();

  const pageHref = (target: number) => {
    const next = new URLSearchParams(keptParams);
    next.set("page", String(target));
    if (downloadsPage > 1) next.set("downloads_page", String(downloadsPage));
    return `/admin/audit?${next.toString()}`;
  };

  const downloadsHref = (target: number) => {
    const next = new URLSearchParams(keptParams);
    next.set("downloads_page", String(target));
    if (page > 1) next.set("page", String(page));
    return `/admin/audit?${next.toString()}`;
  };

  const exportHref = `/api/admin/export/audit${kept ? `?${kept}` : ""}`;

  const hasFilters = Boolean(search || action || actorId || since);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Audit history</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            Every action an admin takes on ROS is recorded here: who did it,
            when, and what the value was before and after. This is the history
            the settings page refers to.
          </p>
        </div>
        <a
          href={exportHref}
          className="inline-flex min-h-10 items-center gap-2 rounded-control border border-primary px-4 text-sm font-bold text-primary hover:bg-info-bg"
        >
          <Download className="size-4" aria-hidden />
          Export this view as CSV
        </a>
      </div>

      <section className="mt-8">
        <h2 className="flex items-center gap-2">
          <History className="size-5 text-primary" aria-hidden />
          Actions
        </h2>

        {/* ---------------------------------------------------------------
            The filters. A trail of thousands of rows is useless if the only
            way to read it is to scroll.
        --------------------------------------------------------------- */}
        <form
          action="/admin/audit"
          method="get"
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="audit-search"
              className="block text-xs font-bold uppercase tracking-wide text-muted"
            >
              Search
            </label>
            <input
              id="audit-search"
              name="q"
              type="search"
              defaultValue={search}
              placeholder="Action, record or detail"
              className="mt-1 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="audit-action"
              className="block text-xs font-bold uppercase tracking-wide text-muted"
            >
              Action
            </label>
            <select
              id="audit-action"
              name="action"
              defaultValue={action}
              className="mt-1 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Every action</option>
              {audit.actionOptions.map((option) => (
                <option key={option} value={option}>
                  {auditActionLabel(option)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-actor"
              className="block text-xs font-bold uppercase tracking-wide text-muted"
            >
              Who
            </label>
            <select
              id="audit-actor"
              name="actor"
              defaultValue={actorId}
              className="mt-1 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Anyone</option>
              {audit.actorOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-since"
              className="block text-xs font-bold uppercase tracking-wide text-muted"
            >
              Since
            </label>
            <input
              id="audit-since"
              name="since"
              type="date"
              defaultValue={since}
              className="mt-1 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-control border border-primary bg-primary px-4 text-sm font-bold text-white"
            >
              Apply filters
            </button>
            {hasFilters ? (
              <Link
                href="/admin/audit"
                className="inline-flex min-h-10 items-center rounded-control border border-line-strong px-4 text-sm font-bold text-ink hover:bg-slate-100"
              >
                Clear filters
              </Link>
            ) : null}
          </div>
        </form>

        <DataState
          error={auditError}
          title="The audit history could not be loaded"
          description="These entries could not be read, so the history below is empty for a reason other than there being nothing recorded."
          retryHref="/admin/audit"
        >
          {audit.optionError ? (
            <DashAlert tone="warning">
              The filter lists could not be loaded, so the action and person
              filters are empty. The history below is complete.
            </DashAlert>
          ) : null}
          {entries.length > 0 ? (
            <>
              <div className="mt-4 overflow-x-auto rounded-surface border border-line bg-surface">
                <table className="w-full min-w-[720px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left">
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">When</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">Who</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">What changed</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">Before and after</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => {
                      const details = auditDetails(entry.metadata);
                      const entityHref = auditEntityHref(
                        entry.entityType,
                        entry.entityId,
                        entry.metadata,
                      );

                      return (
                        <tr key={entry.id} className="border-b border-line align-top last:border-0">
                          <td className="px-4 py-3 whitespace-nowrap text-muted">
                            <span className="block font-bold text-foreground">
                              {formatRelativeTime(entry.createdAt)}
                            </span>
                            <span className="block text-xs">
                              {formatDateTime(entry.createdAt)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-foreground">
                            {entry.actorName ?? "System"}
                          </td>
                          <td className="px-4 py-3">
                            <span className="block font-bold text-foreground">
                              {auditActionLabel(entry.action)}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {auditEntityLabel(entry.entityType)}
                              {entityHref ? (
                                <>
                                  {" · "}
                                  <Link
                                    href={entityHref}
                                    className="font-bold text-primary underline underline-offset-4"
                                  >
                                    Open the {auditEntityLabel(entry.entityType).toLowerCase()}
                                  </Link>
                                </>
                              ) : null}
                            </span>
                            {details.length > 0 ? (
                              <span className="mt-1 block text-xs text-muted">
                                {details.join(", ")}
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {entry.previousValue !== null ||
                            entry.newValue !== null ? (
                              <span className="block space-y-1">
                                {entry.previousValue ? (
                                  <span className="block">
                                    <span className="text-xs font-bold uppercase text-muted">Was</span>{" "}
                                    {entry.previousValue}
                                  </span>
                                ) : null}
                                {entry.newValue ? (
                                  <span className="block">
                                    <span className="text-xs font-bold uppercase text-muted">Now</span>{" "}
                                    {entry.newValue}
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-xs">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                pageCount={pageCount}
                total={total}
                noun="entry"
                makeHref={pageHref}
              />
            </>
          ) : (
            <>
              <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
                {hasFilters
                  ? "No admin actions match these filters."
                  : "No admin actions have been recorded yet."}
              </p>
              {hasFilters ? (
                <p className="mt-2 text-sm text-muted">
                  <Link href="/admin/audit" className="font-bold text-primary underline underline-offset-4">
                    Clear the filters
                  </Link>
                </p>
              ) : null}
            </>
          )}
        </DataState>
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2">
          <Download className="size-5 text-primary" aria-hidden />
          Data downloads
        </h2>
        <p className="mt-1 text-sm text-muted">
          Every export that has been downloaded, and who downloaded it. A
          download of a list of people is an action worth recording, so it is
          kept here.
        </p>

        <DataState
          error={downloadsError}
          title="The download list could not be loaded"
          description="These downloads could not be read, so the list below is empty for a reason other than there being none."
          retryHref="/admin/audit"
        >
          {downloads.downloads.length > 0 ? (
            <>
              <div className="mt-4 overflow-x-auto rounded-surface border border-line bg-surface">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left">
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">When</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">Who</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">What</th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-muted">Rows</th>
                    </tr>
                  </thead>
                  <tbody>
                    {downloads.downloads.map((download) => (
                      <tr key={download.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-3 whitespace-nowrap text-muted">
                          <span className="block font-bold text-foreground">
                            {formatRelativeTime(download.createdAt)}
                          </span>
                          <span className="block text-xs">
                            {formatDateTime(download.createdAt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-foreground">
                          {download.actorName ?? "System"}
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {download.exportType.replace(/[._]/g, " ")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {download.rowCount ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={downloadsPage}
                pageCount={downloadsPageCount}
                total={downloadsTotal}
                noun="download"
                makeHref={downloadsHref}
              />
            </>
          ) : (
            <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
              No data has been downloaded yet.
            </p>
          )}
        </DataState>
      </section>
    </div>
  );
}

export default function AdminAuditPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
