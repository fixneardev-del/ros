import { createServerSupabase } from "@/lib/supabase/server";
import { failedWith, loaded, type LoadResult } from "@/lib/data/load-state";
import type { RatingSummary } from "@/lib/ranking";
import type { Review } from "@/lib/types";

export type ReviewWithAuthor = Review & {
  reviewer: { full_name: string | null } | null;
  job: { title: string | null } | null;
};

/**
 * The reviews table arrives with migration 0006. Until that migration has
 * been applied the query fails, so every helper here reports the failure
 * rather than pretending the table is empty.
 *
 * Every helper returns a `LoadResult`, because "no reviews yet" and "the
 * reviews could not be read" are different facts and a page that shows one
 * when it means the other is telling the reader something untrue.
 */

/** The reviews written about this person. */
export async function getReviewsForUser(
  userId: string,
): Promise<LoadResult<ReviewWithAuthor[]>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "*, reviewer:profiles!reviews_reviewer_id_fkey(full_name), job:job_requests!reviews_job_id_fkey(title)",
    )
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return failedWith(
      "reviews for user",
      error,
      "The reviews for this profile could not be loaded.",
      [],
    );
  }

  return loaded((data ?? []) as unknown as ReviewWithAuthor[]);
}

/**
 * The reviews this person has written.
 *
 * This is the mirror image of `getReviewsForUser`, and it is the one the
 * dashboards need. A review belongs to its author, so "have I reviewed this
 * job?" has to be answered with `reviewer_id`, not `reviewee_id`. Asking the
 * wrong question here is what made the "leave a review" prompt appear
 * forever after the review had been given.
 */
export async function getReviewsByReviewer(
  userId: string,
): Promise<LoadResult<ReviewWithAuthor[]>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "*, reviewee:profiles!reviews_reviewee_id_fkey(full_name), job:job_requests!reviews_job_id_fkey(title)",
    )
    .eq("reviewer_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return failedWith(
      "reviews by reviewer",
      error,
      "The reviews you have written could not be loaded.",
      [],
    );
  }

  return loaded((data ?? []) as unknown as ReviewWithAuthor[]);
}

export async function getReviewSummaryForUser(
  userId: string,
): Promise<LoadResult<{ average: number | null; count: number }>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select("rating")
    .eq("reviewee_id", userId);

  if (error) {
    return failedWith(
      "review summary",
      error,
      "The rating summary could not be loaded.",
      { average: null, count: 0 },
    );
  }

  const ratings = ((data ?? []) as { rating: number }[])
    .map((row) => Number(row.rating))
    .filter((value) => Number.isFinite(value));

  if (ratings.length === 0) return loaded({ average: null, count: 0 });

  const total = ratings.reduce((sum, value) => sum + value, 0);
  return loaded({
    average: Math.round((total / ratings.length) * 10) / 10,
    count: ratings.length,
  });
}

export async function getReviewsForJob(
  jobId: string,
): Promise<LoadResult<ReviewWithAuthor[]>> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "*, reviewer:profiles!reviews_reviewer_id_fkey(full_name), job:job_requests!reviews_job_id_fkey(title)",
    )
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });

  if (error) {
    return failedWith(
      "reviews for job",
      error,
      "The reviews for this job could not be loaded.",
      [],
    );
  }

  return loaded((data ?? []) as unknown as ReviewWithAuthor[]);
}

/**
 * The rating summary for several providers at once, so the search results can
 * be ordered without one query per provider.
 */
export async function getProviderRatingSummaries(
  providerIds: string[],
): Promise<LoadResult<Map<string, RatingSummary>>> {
  const summaries = new Map<string, RatingSummary>();
  if (providerIds.length === 0) return loaded(summaries);

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("reviews")
    .select("reviewee_id, rating")
    .in("reviewee_id", providerIds);

  if (error) {
    return failedWith(
      "provider rating summaries",
      error,
      "The ratings could not be loaded.",
      summaries,
    );
  }

  const totals = new Map<string, { sum: number; count: number }>();

  for (const row of (data ?? []) as { reviewee_id: string; rating: number }[]) {
    const rating = Number(row.rating);
    if (!Number.isFinite(rating)) continue;

    const current = totals.get(row.reviewee_id) ?? { sum: 0, count: 0 };
    current.sum += rating;
    current.count += 1;
    totals.set(row.reviewee_id, current);
  }

  for (const providerId of providerIds) {
    const total = totals.get(providerId);
    if (!total) {
      summaries.set(providerId, { average: null, count: 0 });
      continue;
    }

    summaries.set(providerId, {
      average: Math.round((total.sum / total.count) * 10) / 10,
      count: total.count,
    });
  }

  return loaded(summaries);
}
