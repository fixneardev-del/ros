import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { failedWith, loaded, type LoadResult } from "@/lib/data/load-state";
import { auditActionLabel, auditDetails } from "@/lib/audit-labels";

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
  actorName: string | null;
  actorEmail: string | null;
}

export interface ExportDownload {
  id: string;
  exportType: string;
  rowCount: number | null;
  createdAt: string;
  actorName: string | null;
}

export interface AuditFilters {
  /** Free text over the action, the entity and the details. */
  search?: string;
  /** An exact action, e.g. "provider.approved". */
  action?: string;
  /** An exact actor id. */
  actorId?: string;
  /** ISO date; only entries from this day onwards. */
  since?: string;
}

export interface AuditPage {
  entries: AuditEntry[];
  /** How many entries match the filters, not just this page. */
  total: number;
  /** The filters that were applied, for the summary line. */
  filters: AuditFilters;
  /** The actions present in the trail, for the filter dropdown. */
  actionOptions: string[];
  /** The actors present in the trail, for the filter dropdown. */
  actorOptions: Array<{ id: string; name: string }>;
  /**
   * Why the filter dropdowns are empty, when they are empty because the
   * read failed rather than because the trail is empty.
   */
  optionError: string | null;
}

const AUDIT_COLUMNS =
  "id, action, entity_type, entity_id, metadata, previous_value, new_value, created_at, actor:profiles!audit_log_actor_id_fkey(full_name)";

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown> | null;
  previous_value: string | null;
  new_value: string | null;
  created_at: string;
  actor: { full_name: string | null } | null;
};

function toEntry(row: AuditRow): AuditEntry {
  return {
    id: row.id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    metadata: row.metadata ?? {},
    previousValue: row.previous_value,
    newValue: row.new_value,
    createdAt: row.created_at,
    actorName: row.actor?.full_name ?? null,
    actorEmail: null,
  };
}

/**
 * The trail, filtered, counted and paged.
 *
 * The old read took everything up to a hard limit and stopped, with no
 * indication that there was more. There was no way to search, no way to
 * narrow by action or by person, and no way to say "show me what happened
 * last Tuesday". This one takes the filters, reports how many entries match
 * in total, and returns one page of them.
 */
export async function getAuditEntries({
  limit = 50,
  offset = 0,
  filters = {},
}: {
  limit?: number;
  offset?: number;
  filters?: AuditFilters;
} = {}): Promise<LoadResult<AuditPage>> {
  const empty: AuditPage = {
    entries: [],
    total: 0,
    filters,
    actionOptions: [],
    actorOptions: [],
    optionError: null,
  };

  if (!isSupabaseConfigured()) return loaded(empty);

  const supabase = await createServerSupabase();

  // The count is asked for explicitly. Without it the query returns the
  // page and nothing else, so "total" was the length of the page and the
  // trail past the first page could never be reached.
  let query = supabase
    .from("audit_log")
    .select(AUDIT_COLUMNS, { count: "exact" });

  if (filters.action) query = query.eq("action", filters.action);
  if (filters.actorId) query = query.eq("actor_id", filters.actorId);
  if (filters.since) query = query.gte("created_at", filters.since);

  if (filters.search) {
    const needle = filters.search.trim();
    if (needle) {
      // PostgREST's `or` filter is the only way to search across several
      // columns at once. The characters that separate filters have to be
      // removed, and so do the ones that mean "anything" to `ilike`,
      // because a `*` in the search box would otherwise turn the search
      // into a search for everything.
      const encoded = needle.replace(/[,()*%\\]/g, " ");
      query = query.or(
        `action.ilike.*${encoded}*,entity_type.ilike.*${encoded}*,entity_id.ilike.*${encoded}*`,
      );
    }
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return failedWith(
      "audit entries",
      error,
      "The audit history could not be loaded. Please try again.",
      empty,
    );
  }

  const entries = ((data ?? []) as unknown as AuditRow[]).map(toEntry);

  // The filter dropdowns need to know what is in the trail. They are read
  // from the whole trail rather than the current page, so an action that is
  // on page three can still be chosen.
  const [optionsResult, actorsResult] = await Promise.all([
    supabase.from("audit_log").select("action").limit(1000),
    supabase
      .from("audit_log")
      .select("actor_id, actor:profiles!audit_log_actor_id_fkey(full_name)")
      .limit(1000),
  ]);

  const actionOptions = [
    ...new Set(
      ((optionsResult.data ?? []) as Array<{ action: string }>).map(
        (row) => row.action,
      ),
    ),
  ].sort();

  const actorMap = new Map<string, string>();
  for (const row of (actorsResult.data ?? []) as unknown as Array<{
    actor_id: string | null;
    actor: { full_name: string | null } | null;
  }>) {
    if (!row.actor_id) continue;
    actorMap.set(row.actor_id, row.actor?.full_name ?? "Unknown");
  }

  const actorOptions = [...actorMap.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // The entries are readable even when the filter lists are not. The
  // dropdowns are then empty for a reason the page has to say out loud,
  // because an empty dropdown next to a full table looks like a trail with
  // one kind of action in it.
  const optionError = optionsResult.error ?? actorsResult.error
    ? "The filter lists could not be loaded."
    : null;

  return loaded({
    entries,
    total: count ?? entries.length,
    filters,
    actionOptions,
    actorOptions,
    optionError,
  });
}

/**
 * Every export download. A download of a list of people is an action worth
 * recording, so it is written to its own table.
 */
export async function getExportDownloads({
  limit = 50,
  offset = 0,
}: {
  limit?: number;
  offset?: number;
} = {}): Promise<LoadResult<{ downloads: ExportDownload[]; total: number }>> {
  const empty = { downloads: [], total: 0 };
  if (!isSupabaseConfigured()) return loaded(empty);

  const supabase = await createServerSupabase();
  const { data, error, count } = await supabase
    .from("export_downloads")
    .select(
      "id, export_type, row_count, created_at, actor:profiles!export_downloads_actor_id_fkey(full_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return failedWith(
      "export downloads",
      error,
      "The list of downloads could not be loaded. Please try again.",
      empty,
    );
  }

  const downloads = ((data ?? []) as unknown as Array<{
    id: string;
    export_type: string;
    row_count: number | null;
    created_at: string;
    actor: { full_name: string | null } | null;
  }>).map((row) => ({
    id: row.id,
    exportType: row.export_type,
    rowCount: row.row_count,
    createdAt: row.created_at,
    actorName: row.actor?.full_name ?? null,
  }));

  return loaded({ downloads, total: count ?? downloads.length });
}

export async function recordExportDownload(
  actorId: string | null,
  exportType: string,
  rowCount: number | null,
) {
  if (!isSupabaseConfigured()) return;

  const supabase = await createServerSupabase();
  await supabase.from("export_downloads").insert({
    actor_id: actorId,
    export_type: exportType,
    row_count: rowCount,
  });
}

/**
 * The trail as CSV rows.
 *
 * The export has to say the same thing as the page: who, when, what, and
 * what the value was before and after. A CSV that only carried the raw
 * action string would not be the export of the page in front of the admin.
 */
export function auditEntriesToCsvRows(entries: AuditEntry[]) {
  return [
    [
      "when",
      "who",
      "action",
      "entity_type",
      "entity_id",
      "details",
      "was",
      "now",
    ],
    ...entries.map((entry) => {
      const details = auditDetails(entry.metadata);
      return [
        entry.createdAt,
        entry.actorName ?? "System",
        auditActionLabel(entry.action),
        entry.entityType,
        entry.entityId,
        details.join("; "),
        entry.previousValue ?? "",
        entry.newValue ?? "",
      ];
    }),
  ];
}
