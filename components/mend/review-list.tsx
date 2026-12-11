import { Star } from "lucide-react";
import type { ReviewWithAuthor } from "@/lib/data/reviews";

export type ReviewSummary = {
  average: number | null;
  count: number;
};

/**
 * The rating shown on a profile. When there is no stored review yet it says
 * so in plain words rather than showing an empty score.
 */
export function ReviewScore({
  summary,
  subject,
}: {
  summary: ReviewSummary;
  subject: "customer" | "provider";
}) {
  const average = summary.average;

  if (summary.count === 0 || average === null) {
    return (
      <p className="text-sm text-muted">
        <span className="font-bold text-foreground">No reviews yet.</span>{" "}
        This {subject} currently doesn&apos;t have any reviews. After a
        completed job, the other side can leave feedback here.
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

/** The list of written reviews, newest first. */
export function ReviewList({
  reviews,
  emptyText,
}: {
  reviews: ReviewWithAuthor[];
  emptyText?: string;
}) {
  if (reviews.length === 0) {
    return (
      <p className="text-sm text-muted">
        {emptyText ?? "No written reviews yet."}
      </p>
    );
  }

  return (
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
  );
}
