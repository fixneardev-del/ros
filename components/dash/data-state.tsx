import type { ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The three states a piece of data can be in.
 *
 * A page that loads data has to tell three situations apart, because they
 * need different words and different actions:
 *
 * - **Loading** — the answer is on its way. Show a skeleton that holds the
 *   shape of the content, so the page does not jump when it arrives.
 * - **Genuinely empty** — the read worked and there is nothing. Say so
 *   plainly and offer the next step.
 * - **Failed** — the read did not work. Say that too, and offer a way to try
 *   again. An empty state shown for a failed read is a lie.
 *
 * `DataState` is the piece that keeps the three apart: it takes the error
 * from a `LoadResult` and shows the failed state when there is one.
 */

/** A shimmer block that holds the space a piece of content will take. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-control bg-slate-100", className)}
    />
  );
}

/** A list of skeleton rows, for a table or a stack of cards. */
export function SkeletonList({
  rows = 3,
  className,
  rowClassName,
}: {
  rows?: number;
  className?: string;
  rowClassName?: string;
}) {
  return (
    <div className={cn("space-y-3", className)} aria-hidden>
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className={cn("h-12 w-full", rowClassName)} />
      ))}
    </div>
  );
}

/** A block of skeleton text, for a paragraph of copy. */
export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          className={cn("h-3 w-full", index === lines - 1 ? "w-2/3" : undefined)}
        />
      ))}
    </div>
  );
}

/**
 * The failed state.
 *
 * It never says "there is nothing here", because that is not what happened.
 */
export function ErrorState({
  title = "This could not be loaded",
  description,
  retryHref,
  className,
}: {
  title?: string;
  description: string;
  retryHref?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-surface border border-danger-bg bg-danger-bg p-5 text-sm",
        className,
      )}
    >
      <p className="flex items-center gap-2 font-bold text-danger-fg">
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        {title}
      </p>
      <p className="mt-2 text-ink">{description}</p>
      {retryHref ? (
        <a
          href={retryHref}
          className="mt-3 inline-flex items-center gap-1.5 font-bold text-primary underline underline-offset-4"
        >
          <RotateCw className="size-4" aria-hidden />
          Try again
        </a>
      ) : null}
    </div>
  );
}

/**
 * The switch between a failed read and the content.
 *
 * Pass the error from a `LoadResult`. When it is null the children render
 * normally; when it is set the failed state renders instead, so a broken
 * query can never be mistaken for an empty one.
 */
export function DataState({
  error,
  title,
  description,
  retryHref,
  children,
}: {
  error: string | null;
  title?: string;
  description?: string;
  retryHref?: string;
  children: ReactNode;
}) {
  if (error) {
    return (
      <ErrorState
        title={title}
        description={description ?? error}
        retryHref={retryHref}
      />
    );
  }

  return <>{children}</>;
}
