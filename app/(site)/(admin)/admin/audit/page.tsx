import { Suspense } from "react";
import type { Metadata } from "next";
import { Download, History } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getAuditEntries, getExportDownloads } from "@/lib/data/audit";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin audit history" };

const actionLabels: Record<string, string> = {
  "setting.updated": "Changed a public setting",
  "provider.approved": "Approved a provider",
  "provider.rejected": "Did not approve a provider",
  "provider.suspended": "Suspended a provider",
  "provider.reinstated": "Reinstated a provider",
  "provider.updated": "Edited a provider profile",
  "provider.applied": "A provider applied",
  "job.removed": "Removed a job",
  "offer.removed": "Removed an offer",
  "report.resolved": "Resolved a report",
  "category.updated": "Changed a service category",
  "category.created": "Added a service category",
  "district.updated": "Changed a pilot area",
  "district.created": "Added a pilot area",
  "review.created": "Left a review",
  "community.post.created": "Posted to the community",
  "community.post.hidden": "Hid a community post",
  "community.post.shown": "Made a community post visible again",
};

function describe(entry: {
  action: string;
  entityType: string;
  metadata: Record<string, unknown>;
}) {
  const base = actionLabels[entry.action] ?? entry.action.replace(/[._]/g, " ");

  const details: string[] = [];
  if (typeof entry.metadata.label === "string") details.push(entry.metadata.label);
  if (typeof entry.metadata.status === "string") {
    details.push(`status set to ${entry.metadata.status}`);
  }
  if (typeof entry.metadata.reason === "string") {
    details.push(entry.metadata.reason);
  }
  if (typeof entry.metadata.rating === "number") {
    details.push(`${entry.metadata.rating} out of 5`);
  }
  if (typeof entry.metadata.job_id === "string") {
    details.push(`job ${entry.metadata.job_id.slice(0, 8)}`);
  }

  return details.length > 0 ? `${base} (${details.join(", ")})` : base;
}

async function AuditContent() {
  await requireAdmin();
  const [entries, downloads] = await Promise.all([
    getAuditEntries(),
    getExportDownloads(),
  ]);

  return (
    <div>
      <div>
        <p className="dash-kicker">Admin</p>
        <h1 className="mt-2">Audit history</h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          Every action an admin takes on ROS is recorded here: who did it,
          when, and what the value was before and after. This is the history
          the settings page refers to.
        </p>
      </div>

      <section className="mt-8">
        <h2 className="flex items-center gap-2">
          <History className="size-5 text-primary" aria-hidden />
          Actions
        </h2>

        {entries.length > 0 ? (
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
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-line align-top last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {formatDate(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-bold text-foreground">
                      {entry.actorName ?? "System"}
                    </td>
                    <td className="px-4 py-3">
                      {describe({
                        action: entry.action,
                        entityType: entry.entityType,
                        metadata: entry.metadata,
                      })}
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
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
            No admin actions have been recorded yet.
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="flex items-center gap-2">
          <Download className="size-5 text-primary" aria-hidden />
          Data downloads
        </h2>
        <p className="mt-1 text-sm text-muted">
          Every export that has been downloaded, and who downloaded it.
        </p>

        {downloads.length > 0 ? (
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
                {downloads.map((download) => (
                  <tr key={download.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {formatDate(download.createdAt)}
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
        ) : (
          <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
            No data has been downloaded yet.
          </p>
        )}
      </section>
    </div>
  );
}

export default function AdminAuditPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <AuditContent />
    </Suspense>
  );
}
