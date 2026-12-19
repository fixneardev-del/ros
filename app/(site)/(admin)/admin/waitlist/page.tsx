import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getInterestSignups } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { DataState } from "@/components/dash/data-state";

export const metadata: Metadata = { title: "Admin waitlist" };

async function WaitlistContent() {
  await requireAdmin();
  const { data: signups, error: waitlistError } = await getInterestSignups();

  const byDistrict = new Map<string, number>();
  const byService = new Map<string, number>();
  let capturesService = false;

  for (const signup of signups) {
    const district = (signup.district ?? signup.postcode ?? "")
      .trim()
      .toUpperCase();
    const districtKey = district || "Not given";
    byDistrict.set(districtKey, (byDistrict.get(districtKey) ?? 0) + 1);

    if (signup.service && signup.service.trim()) {
      capturesService = true;
      const service = signup.service.trim();
      byService.set(service, (byService.get(service) ?? 0) + 1);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Waitlist</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            People who asked to be told when ROS reaches their area. This is
            the demand signal for where to expand next.
          </p>
        </div>
        {/* A plain anchor, not a client side link, so the file downloads. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/api/admin/export/waitlist"
          className="inline-flex min-h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-sm font-bold text-foreground hover:bg-info-bg"
        >
          Download the waitlist
        </a>
      </div>

      <DataState
        error={waitlistError}
        title="The waitlist could not be loaded"
        description="The waitlist could not be read from the database. Nothing here has been counted as empty."
        retryHref="/admin/waitlist"
      >
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="text-sm font-bold text-muted">People waiting</p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {signups.length}
            </p>
          </div>
          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="text-sm font-bold text-muted">Different areas</p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {byDistrict.size}
            </p>
          </div>
          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="text-sm font-bold text-muted">Services requested</p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {capturesService ? byService.size : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="rounded-surface border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <MapPin className="size-4 text-primary" aria-hidden />
              By area
            </h2>
            {byDistrict.size > 0 ? (
              <ul className="mt-4 space-y-2 text-sm">
                {[...byDistrict.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, count]) => (
                    <li
                      key={name}
                      className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0"
                    >
                      <span className="font-bold text-foreground">{name}</span>
                      <span className="tabular-nums">{count}</span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Nobody has joined yet.</p>
            )}
          </section>

          <section className="rounded-surface border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-bold">
              <Mail className="size-4 text-primary" aria-hidden />
              By service wanted
            </h2>
            {capturesService ? (
              <ul className="mt-4 space-y-2 text-sm">
                {[...byService.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, count]) => (
                    <li
                      key={name}
                      className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0"
                    >
                      <span className="font-bold text-foreground">{name}</span>
                      <span className="tabular-nums">{count}</span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">
                The waitlist form records an email address and a postcode. It does
                not ask which service the person wants, so this breakdown is not
                available yet. Adding the field would let the dashboard show
                demand by service as well as by area.
              </p>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-surface border border-line bg-surface p-5">
          <h2 className="font-bold">Everyone on the list</h2>
          {signups.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="py-2 pr-4 text-xs font-bold uppercase tracking-wide text-muted">Email</th>
                    <th scope="col" className="py-2 pr-4 text-xs font-bold uppercase tracking-wide text-muted">Postcode</th>
                    <th scope="col" className="py-2 pr-4 text-xs font-bold uppercase tracking-wide text-muted">Service</th>
                    <th scope="col" className="py-2 text-xs font-bold uppercase tracking-wide text-muted">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {signups.map((signup) => (
                    <tr key={`${signup.email}-${signup.created_at}`} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-4 font-bold text-foreground">
                        {signup.email}
                      </td>
                      <td className="py-2.5 pr-4 text-muted">{signup.postcode}</td>
                      <td className="py-2.5 pr-4 text-muted">
                        {signup.service || "—"}
                      </td>
                      <td className="py-2.5 whitespace-nowrap text-muted">
                        {formatDate(signup.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">
              Nobody has joined the waitlist yet.
            </p>
          )}
        </section>
      </DataState>
    </div>
  );
}

export default function AdminWaitlistPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <WaitlistContent />
    </Suspense>
  );
}
