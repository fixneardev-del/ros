import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";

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

/**
 * The audit history. It records who did what, when, and — for a setting or
 * a status change — what the value was before and after.
 */
export async function getAuditEntries(limit = 200): Promise<AuditEntry[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("audit_log")
    .select(
      "id, action, entity_type, entity_id, metadata, previous_value, new_value, created_at, actor:profiles!audit_log_actor_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return [];

  return ((data ?? []) as unknown as Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    metadata: Record<string, unknown> | null;
    previous_value: string | null;
    new_value: string | null;
    created_at: string;
    actor: { full_name: string | null } | null;
  }>).map((row) => ({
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
  }));
}

/**
 * Every export download. A download of a list of people is an action worth
 * recording, so it is written to its own table.
 */
export async function getExportDownloads(limit = 100): Promise<ExportDownload[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("export_downloads")
    .select(
      "id, export_type, row_count, created_at, actor:profiles!export_downloads_actor_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return [];

  return ((data ?? []) as unknown as Array<{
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
