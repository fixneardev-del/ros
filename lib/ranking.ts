/**
 * How providers are ordered on the search results.
 *
 * The rule has to be explainable, because a customer is about to trust
 * someone with their home. A plain average of the star ratings is not enough:
 * one five star review would beat a provider with twenty reviews averaging
 * 4.8, which is not a fair comparison.
 *
 * So the score is a weighted average. Every provider starts with the
 * marketplace average as if they had a few unremarkable reviews, and their
 * real reviews push the score up or down from there.
 *
 *   score = (prior weight x marketplace average + sum of ratings)
 *           / (prior weight + number of reviews)
 *
 * A provider with no reviews sits exactly on the marketplace average, so they
 * still appear in the results but never look "proven" on the strength of
 * nothing. A provider with many good reviews climbs well above it.
 */

export interface RatingSummary {
  average: number | null;
  count: number;
}

/** The score a provider is assumed to have before any reviews arrive. */
export const MARKETPLACE_PRIOR = 4.0;

/**
 * How many notional reviews the prior is worth. Three is enough that a
 * single review cannot swing a provider to the top of the list, but small
 * enough that a handful of real reviews still counts for a lot.
 */
export const PRIOR_WEIGHT = 3;

/**
 * The score used to order providers. Higher is better.
 */
export function weightedRating(summary: RatingSummary): number {
  if (summary.count === 0 || summary.average === null) {
    return MARKETPLACE_PRIOR;
  }

  return (
    (PRIOR_WEIGHT * MARKETPLACE_PRIOR + summary.average * summary.count) /
    (PRIOR_WEIGHT + summary.count)
  );
}

/**
 * The plain sentence shown under the results so the order is never a black
 * box.
 */
export const RANKING_EXPLANATION =
  "Providers are ordered by their review score. A provider with no reviews yet sits at the marketplace average, so more reviews push a good provider to the top.";

/**
 * Orders providers by their review score, then by how many reviews they have,
 * then by name so the order never changes between two visits.
 *
 * The score is deliberately not the number shown to the customer. Customers
 * see the real average, which is what their review contributed to.
 */
export function rankProviders<T extends { user_id: string; display_name?: string }>(
  providers: T[],
  ratings: Map<string, RatingSummary>,
): T[] {
  return [...providers].sort((a, b) => {
    const scoreA = weightedRating(ratings.get(a.user_id) ?? { average: null, count: 0 });
    const scoreB = weightedRating(ratings.get(b.user_id) ?? { average: null, count: 0 });

    if (scoreB !== scoreA) return scoreB - scoreA;

    const countA = ratings.get(a.user_id)?.count ?? 0;
    const countB = ratings.get(b.user_id)?.count ?? 0;
    if (countB !== countA) return countB - countA;

    return (a.display_name ?? "").localeCompare(b.display_name ?? "");
  });
}
