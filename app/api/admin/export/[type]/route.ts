import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/permissions";
import {
  getAdminJobs,
  getAdminOffers,
  getAdminProviders,
  getInterestSignups,
} from "@/lib/data/admin";
import {
  auditEntriesToCsvRows,
  getAuditEntries,
  recordExportDownload,
} from "@/lib/data/audit";
import { toCsv } from "@/lib/csv";

type Params = Promise<{ type: string }>;

function csvResponse(filename: string, csv: string) {
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

/**
 * A download that could not be read.
 *
 * The export used to write the header row and nothing else when a query
 * failed, which is a file that looks like a complete answer to "there is
 * nothing here". A failed read is reported as a failure instead.
 */
function exportFailed() {
  return NextResponse.json(
    { error: "The export could not be read" },
    { status: 500 },
  );
}

export async function GET(request: Request, { params }: { params: Params }) {
  const context = await getSessionContext();

  // The check runs on the server for every download, not just for the page
  // that links to it. A signed-in non-admin gets a 403 and no data.
  if (!context.user || context.profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { type } = await params;
  const stamp = new Date().toISOString().slice(0, 10);

  if (type === "providers") {
    const { data: providers, error } = await getAdminProviders();
    if (error) return exportFailed();
    const rows: Array<Array<unknown>> = [
      [
        "user_id",
        "display_name",
        "account_name",
        "status",
        "provider_type",
        "pilot_areas",
        "services",
        "created_at",
      ],
      ...providers.map((provider) => [
        provider.user_id,
        provider.display_name,
        provider.profiles?.full_name ?? "",
        provider.status,
        provider.provider_type,
        provider.service_districts.join(" "),
        provider.provider_services
          .map((service) => service.service_categories?.name)
          .filter(Boolean)
          .join(" "),
        provider.created_at,
      ]),
    ];
    await recordExportDownload(context.user.id, "providers", providers.length);
    return csvResponse(`providers-${stamp}.csv`, toCsv(rows));
  }

  if (type === "jobs") {
    const { data: jobs, error } = await getAdminJobs();
    if (error) return exportFailed();
    const rows: Array<Array<unknown>> = [
      [
        "id",
        "title",
        "customer",
        "status",
        "category",
        "district",
        "postcode",
        "offers",
        "created_at",
        "removed_reason",
      ],
      ...jobs.map((job) => [
        job.id,
        job.title,
        job.profiles?.full_name ?? "",
        job.status,
        job.service_categories?.name ?? "",
        job.postcode_district,
        job.postcode,
        job.provider_offers?.[0]?.count ?? 0,
        job.created_at,
        job.removed_reason ?? "",
      ]),
    ];
    await recordExportDownload(context.user.id, "jobs", jobs.length);
    return csvResponse(`jobs-${stamp}.csv`, toCsv(rows));
  }

  if (type === "offers") {
    const { data: offers, error } = await getAdminOffers();
    if (error) return exportFailed();
    const rows: Array<Array<unknown>> = [
      [
        "id",
        "job",
        "provider",
        "status",
        "price_pence",
        "timeframe",
        "created_at",
      ],
      ...offers.map((offer) => [
        offer.id,
        offer.job_requests?.title ?? "",
        offer.provider_profiles?.display_name ?? "",
        offer.status,
        offer.indicative_price_pence ?? "",
        offer.estimated_timeframe ?? "",
        offer.created_at,
      ]),
    ];
    await recordExportDownload(context.user.id, "offers", offers.length);
    return csvResponse(`offers-${stamp}.csv`, toCsv(rows));
  }

  if (type === "waitlist") {
    const { data: signups, error } = await getInterestSignups();
    if (error) return exportFailed();
    const rows: Array<Array<unknown>> = [
      ["email", "postcode", "district", "service_wanted", "created_at"],
      ...signups.map((signup) => [
        signup.email,
        signup.postcode,
        signup.district ?? "",
        signup.service ?? "",
        signup.created_at,
      ]),
    ];
    await recordExportDownload(context.user.id, "waitlist", signups.length);
    return csvResponse(`waitlist-${stamp}.csv`, toCsv(rows));
  }

  // The audit trail itself. It is the export the admin is most likely to
  // need, because it is the record of what happened and who did it. The
  // filters on the page are carried over, so what is exported is what is
  // on screen.
  if (type === "audit") {
    const url = new URL(request.url);
    const search = url.searchParams.get("q") ?? undefined;
    const action = url.searchParams.get("action") ?? undefined;
    const actorId = url.searchParams.get("actor") ?? undefined;
    const since = url.searchParams.get("since") ?? undefined;

    const { data, error } = await getAuditEntries({
      limit: 10000,
      filters: { search, action, actorId, since },
    });

    if (error) {
      return exportFailed();
    }

    const rows = auditEntriesToCsvRows(data.entries);
    await recordExportDownload(context.user.id, "audit", data.entries.length);
    return csvResponse(`audit-history-${stamp}.csv`, toCsv(rows));
  }

  return NextResponse.json({ error: "Unknown export type" }, { status: 404 });
}
