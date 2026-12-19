import { Star } from "lucide-react";
import type { ReviewWithAuthor } from "@/lib/data/reviews";

export type ReviewSummary = {
  average: number | null;
  count: number;
};

/**
 * The rating shown on a profile.
 *
 * When there is no stored review yet it says so in plain words rather than
 * showing an empty score, and the words say why: reviews only exist because
 * a job was completed. That is different from a profile with no reviews
 * because the page could not be read, which is handled by the caller and
 * never reaches this component.
 */
export function ReviewScore({
  summary,
  subject,
  emptyText,
}: {
  summary: ReviewSummary;
  subject: "customer" | "provider";
  emptyText?: string;
}) {
  const average = summary.average;

  if (summary.count === 0 || average === null) {
    return (
      <p className="text-sm text-muted">
        <span className="font-bold text-foreground">No reviews yet.</span>{" "}
        {emptyText ??
          (subject === "provider"
            ? "This provider has not completed a job on ROS yet, so there is nothing to rate. Reviews appear here after a completed job."
            : "This customer has not completed a job on ROS yet, so there is nothing to rate. Reviews appear here after a completed job.")}
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-bold text-foreground">
          {average.toFixed(1)}
        </span>
        <span className="text-sm text-muted">out of 5</span>
        <span className="flex items-center gap-0.5" aria-hidden>
          {[1, 2, 3, 4, 5].map((value) => (
            <Star
              key={value}
              className={`size-4 ${
                value <= Math.round(average)
                  ? "fill-primary text-primary"
                  : "text-slate-300"
              }`}
            />
          ))}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {summary.count} review{summary.count === 1 ? "" : "s"} from completed
        jobs.
      </p>
    </div>
  );
}

/**
 * The list of written reviews, newest first.
 *
 * `totalCount` is the number of reviews there are in all. When the list is
 * shorter than that, the difference is stated, because a list of twenty
 * under a heading that says forty-seven is a quiet lie.
 */
export function ReviewList({
  reviews,
  emptyText,
  totalCount,
}: {
  reviews: ReviewWithAuthor[];
  emptyText?: string;
  totalCount?: number;
}) {
  if (reviews.length === 0) {
    return (
      <p className="text-sm text-muted">
        {emptyText ??
          "No written reviews yet. A review can only be left after a job is completed, and only by the customer or the provider who did that job."}
      </p>
    );
  }

  const hidden = totalCount !== undefined ? totalCount - reviews.length : 0;

  return (
    <>
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li
            key={review.id}
            className="rounded-control border border-line bg-surface p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-foreground">
                {review.reviewer?.full_name ?? "ROS member"}
              </p>
              <span className="flex items-center gap-1 text-sm font-bold text-foreground">
                <Star className="size-4 fill-primary text-primary" aria-hidden />
                {review.rating}
                <span className="sr-only">out of 5</span>
              </span>
            </div>
            <p className="mt-2 text-sm text-muted">
              {review.job?.title ? `Job: ${review.job.title}` : "Completed job"}
            </p>
            <p className="mt-2 text-sm leading-6 text-foreground">{review.comment}</p>
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Showing the {reviews.length} most recent of {totalCount} reviews.
        </p>
      ) : null}
    </>
  );
}
