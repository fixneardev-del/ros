import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { CommunityPost } from "@/lib/types";

export interface CommunityPostWithAuthor extends CommunityPost {
  author: { full_name: string | null } | null;
}

/**
 * The community feed. Hidden posts never reach the public list; the admin
 * moderation page reads them separately.
 *
 * The community_posts table arrives with migration 0006. Until that migration
 * has been applied the query fails, so the helpers fall back to an empty
 * result instead of taking the page down.
 */
export async function getCommunityPosts(
  limit = 50,
): Promise<CommunityPostWithAuthor[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("community_posts")
    .select("*, author:profiles!community_posts_author_id_fkey(full_name)")
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return [];

  return (data ?? []) as unknown as CommunityPostWithAuthor[];
}

/**
 * Every post, including hidden ones. Used by the admin moderation page only.
 */
export async function getAllCommunityPosts(
  limit = 100,
): Promise<CommunityPostWithAuthor[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("community_posts")
    .select("*, author:profiles!community_posts_author_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return [];

  return (data ?? []) as unknown as CommunityPostWithAuthor[];
}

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
