import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CommunityPost } from "@/lib/types";

export interface CommunityPostWithAuthor extends CommunityPost {
  author: { full_name: string | null } | null;
  is_pinned: boolean;
  report_count: number;
  reports?: CommunityReport[];
}

export interface CommunityReport {
  id: string;
  target_id: string;
  reason: string;
  status: string;
  priority: string;
  created_at: string;
}

export interface CommunityAuthor {
  author_id: string;
  name: string;
  posts: number;
}

export interface CommunityMonitoring {
  total: number;
  hidden: number;
  pinned: number;
  reported: number;
  /** Posts created in the last seven days. */
  thisWeek: number;
  /** Posts created in the last thirty days. */
  thisMonth: number;
  byKind: Array<{ name: string; count: number }>;
  byDistrict: Array<{ name: string; count: number }>;
  topAuthors: CommunityAuthor[];
  /** The most active areas, by posts per day. */
  busiestDay: { label: string; count: number } | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How many posts there are of each kind. Used by the community page header.
 */
export async function getCommunityPostCounts() {
  if (!isSupabaseConfigured()) return { question: 0, tip: 0, experience: 0 };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("community_posts")
    .select("kind")
    .eq("is_hidden", false);

  if (error) return { question: 0, tip: 0, experience: 0 };

  const counts = { question: 0, tip: 0, experience: 0 };
  for (const row of (data ?? []) as { kind: keyof typeof counts }[]) {
    if (row.kind in counts) counts[row.kind] += 1;
  }
  return counts;
}

/**
 * The reports raised against a set of posts.
 *
 * `reports.target_id` is a plain uuid rather than a foreign key, because a
 * report can point at a provider, a job or a community post. There is
 * therefore no relationship for PostgREST to embed, so the reports are read
 * separately and matched here.
 */
async function getReportsForPosts(postIds: string[]) {
  if (postIds.length === 0) return new Map<string, CommunityReport[]>();

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reports")
    .select("id, target_id, reason, status, priority, created_at")
    .eq("target_type", "community_post")
    .in("target_id", postIds);

  if (error) return new Map<string, CommunityReport[]>();

  const reports = new Map<string, CommunityReport[]>();
  for (const row of (data ?? []) as Array<{
    id: string;
    target_id: string;
    reason: string;
    status: string;
    priority: string;
    created_at: string;
  }>) {
    const list = reports.get(row.target_id) ?? [];
    list.push(row);
    reports.set(row.target_id, list);
  }
  return reports;
}

/**
 * The community feed. Pinned posts come first, then the newest.
 *
 * A hidden post is only visible to its author and to an administrator, so
 * the public feed never shows one.
 */
export async function getCommunityPosts(
  limit = 50,
): Promise<CommunityPostWithAuthor[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();

  // The pinned flag arrives with migration 0008. Until that migration has
  // been applied the column does not exist, so the read falls back to the
  // columns that are always there rather than failing.
  let rows = await readPosts(supabase, limit, true);
  if (!rows) rows = (await readPosts(supabase, limit, false)) ?? [];

  const reports = await getReportsForPosts(rows.map((row) => row.id));

  return rows.map((row) => ({
    ...row,
    report_count: reports.get(row.id)?.length ?? 0,
  }));
}

type SupabaseClient = Awaited<ReturnType<typeof createServerSupabase>>;

async function readPosts(
  supabase: SupabaseClient,
  limit: number,
  withPinning: boolean,
): Promise<
  Array<CommunityPost & { author: { full_name: string | null } | null }> | null
> {
  const columns = withPinning
    ? "*, author:profiles!community_posts_author_id_fkey(full_name)"
    : "id, author_id, title, body, kind, postcode_district, is_hidden, created_at, updated_at, author:profiles!community_posts_author_id_fkey(full_name)";

  const { data, error } = await supabase
    .from("community_posts")
    .select(columns)
    .eq("is_hidden", false)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return null;

  return (data ?? []) as unknown as Array<
    CommunityPost & { author: { full_name: string | null } | null }
  >;
}

/**
 * Every post, including hidden ones, with the reports raised against it.
 * Used by the admin moderation page only.
 */
export async function getAllCommunityPosts(
  limit = 200,
): Promise<CommunityPostWithAuthor[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("community_posts")
    .select(
      "*, author:profiles!community_posts_author_id_fkey(full_name)",
    )
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    // The pinned flag and the district column arrive with migration 0008.
    const fallback = await readAllPosts(supabase, limit);
    if (!fallback) return [];
    return fallback;
  }

  const rows = (data ?? []) as unknown as Array<
    CommunityPost & { author: { full_name: string | null } | null }
  >;
  const reports = await getReportsForPosts(rows.map((row) => row.id));

  return rows.map((row) => ({
    ...row,
    report_count: reports.get(row.id)?.length ?? 0,
    reports: reports.get(row.id) ?? [],
  }));
}

async function readAllPosts(
  supabase: SupabaseClient,
  limit: number,
): Promise<CommunityPostWithAuthor[] | null> {
  const { data, error } = await supabase
    .from("community_posts")
    .select(
      "id, author_id, title, body, kind, postcode_district, is_hidden, created_at, updated_at, author:profiles!community_posts_author_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return null;

  return ((data ?? []) as unknown as Array<
    CommunityPost & { author: { full_name: string | null } | null }
  >).map((row) => ({
    ...row,
    is_pinned: false,
    district: row.postcode_district,
    report_count: 0,
    reports: [],
  }));
}

type MonitoringPost = {
  id: string;
  author_id: string;
  kind: string;
  district: string | null;
  is_hidden: boolean;
  is_pinned: boolean;
  created_at: string;
  author: { full_name: string | null } | null;
};

/**
 * The rows the monitoring figures are built from.
 *
 * The pinned flag and the district column arrive with migration 0008, so the
 * read falls back to the columns that are always there.
 */
async function readMonitoringPosts(supabase: SupabaseClient) {
  const full = await supabase
    .from("community_posts")
    .select(
      "id, author_id, kind, district, is_hidden, is_pinned, created_at, author:profiles!community_posts_author_id_fkey(full_name)",
    )
    .limit(5000);

  if (!full.error) {
    return {
      data: (full.data ?? []) as unknown as MonitoringPost[],
      error: null,
    };
  }

  const fallback = await supabase
    .from("community_posts")
    .select(
      "id, author_id, kind, postcode_district, is_hidden, created_at, author:profiles!community_posts_author_id_fkey(full_name)",
    )
    .limit(5000);

  if (fallback.error) {
    return { data: [] as MonitoringPost[], error: fallback.error };
  }

  return {
    data: (
      (fallback.data ?? []) as unknown as Array<
        Omit<MonitoringPost, "district" | "is_pinned"> & {
          postcode_district: string | null;
        }
      >
    ).map((row) => ({
      ...row,
      district: row.postcode_district,
      is_pinned: false,
    })),
    error: null,
  };
}

/**
 * What the community is doing, so an admin can see whether it is healthy
 * before deciding how much moderation to do.
 */
export async function getCommunityMonitoring(): Promise<CommunityMonitoring> {
  const empty: CommunityMonitoring = {
    total: 0,
    hidden: 0,
    pinned: 0,
    reported: 0,
    thisWeek: 0,
    thisMonth: 0,
    byKind: [],
    byDistrict: [],
    topAuthors: [],
    busiestDay: null,
  };

  if (!isSupabaseConfigured()) return empty;

  const supabase = await createServerSupabase();
  const now = Date.now();

  const [postsResult, reportsResult] = await Promise.all([
    readMonitoringPosts(supabase),
    supabase
      .from("reports")
      .select("id, target_type")
      .eq("target_type", "community_post")
      .eq("status", "open"),
  ]);

  if (postsResult.error) return empty;

  const posts = postsResult.data;

  const kindCounts = new Map<string, number>();
  const districtCounts = new Map<string, number>();
  const authorCounts = new Map<string, { name: string; posts: number }>();
  const dayCounts = new Map<string, number>();

  let hidden = 0;
  let pinned = 0;
  let thisWeek = 0;
  let thisMonth = 0;

  for (const post of posts) {
    if (post.is_hidden) hidden += 1;
    if (post.is_pinned) pinned += 1;

    const age = now - new Date(post.created_at).getTime();
    if (age <= 7 * DAY_MS) thisWeek += 1;
    if (age <= 30 * DAY_MS) thisMonth += 1;

    kindCounts.set(post.kind, (kindCounts.get(post.kind) ?? 0) + 1);

    const district = post.district?.trim().toUpperCase();
    if (district) {
      districtCounts.set(district, (districtCounts.get(district) ?? 0) + 1);
    }

    const name = post.author?.full_name ?? "Unknown member";
    const author = authorCounts.get(post.author_id) ?? { name, posts: 0 };
    author.posts += 1;
    authorCounts.set(post.author_id, author);

    const day = post.created_at.slice(0, 10);
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
  }

  const busiestDay = [...dayCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)[0];

  return {
    total: posts.length,
    hidden,
    pinned,
    reported: reportsResult.data?.length ?? 0,
    thisWeek,
    thisMonth,
    byKind: [...kindCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    byDistrict: [...districtCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    topAuthors: [...authorCounts.entries()]
      .map(([author_id, entry]) => ({ author_id, ...entry }))
      .sort((a, b) => b.posts - a.posts)
      .slice(0, 5),
    busiestDay: busiestDay ?? null,
  };
}

/**
 * The moderation log, so the admin can see what has already been done to a
 * post and why.
 */
export async function getCommunityModerationLog(limit = 50) {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("community_moderation")
    .select(
      "id, post_id, action, reason, created_at, actor:profiles!community_moderation_actor_id_fkey(full_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return [];

  return ((data ?? []) as unknown as Array<{
    id: string;
    post_id: string;
    action: string;
    reason: string | null;
    created_at: string;
    actor: { full_name: string | null } | null;
  }>).map((row) => ({
    id: row.id,
    postId: row.post_id,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at,
    actorName: row.actor?.full_name ?? "System",
  }));
}
