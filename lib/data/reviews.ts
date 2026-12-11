import { createServerSupabase } from "@/lib/supabase/server";
import type { Review } from "@/lib/types";

export type ReviewWithAuthor = Review & {
  reviewer: { full_name: string | null } | null;
  job: { title: string | null } | null;
};

/**
 * The reviews table arrives with migration 0006. Until that migration has
 * been applied the query fails, so every helper here falls back to an empty
 * result instead of taking the page down.
 */
export async function getReviewsForUser(
  userId: string,
): Promise<ReviewWithAuthor[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "*, reviewer:profiles!reviews_reviewer_id_fkey(full_name), job:job_requests!reviews_job_id_fkey(title)",
    )
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return [];

  return (data ?? []) as unknown as ReviewWithAuthor[];
}

export async function getReviewSummaryForUser(
  userId: string,
): Promise<{ average: number | null; count: number }> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select("rating")
    .eq("reviewee_id", userId);

  if (error) return { average: null, count: 0 };

  const ratings = ((data ?? []) as { rating: number }[])
    .map((row) => Number(row.rating))
    .filter((value) => Number.isFinite(value));

  if (ratings.length === 0) return { average: null, count: 0 };

  const total = ratings.reduce((sum, value) => sum + value, 0);
  return {
    average: Math.round((total / ratings.length) * 10) / 10,
    count: ratings.length,
  };
}

export async function getReviewsForJob(jobId: string): Promise<Review[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });

  if (error) return [];

  return (data ?? []) as Review[];
}
