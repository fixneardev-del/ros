import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

/**
 * A single figure on the admin dashboard.
 *
 * Every figure shows the count and the plain-English meaning underneath, so
 * a number is never read without its context. When a figure has a queue
 * behind it, the whole card is a link to that queue with the filters
 * already applied.
 */
export function AdminStat({
  label,
  value,
  detail,
  href,
  tone = "neutral",
  children,
}: {
  label: string;
  value: string | number;
  detail?: string;
  href?: string;
  tone?: "neutral" | "good" | "warn" | "bad";
  children?: ReactNode;
}) {
  const toneClass = {
    neutral: "dash-admin-stat",
    good: "dash-admin-stat dash-admin-stat-good",
    warn: "dash-admin-stat dash-admin-stat-warn",
    bad: "dash-admin-stat dash-admin-stat-bad",
  }[tone];

  const body = (
    <>
      <span className="dash-admin-stat-label">{label}</span>
      <span className="dash-admin-stat-value">{value}</span>
      {detail ? (
        <span className="dash-admin-stat-detail">{detail}</span>
      ) : null}
      {children}
      {href ? (
        <span className="dash-admin-stat-link">
          See the records
          <ArrowUpRight className="size-3" aria-hidden />
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={toneClass} style={{ textDecoration: "none" }}>
        {body}
      </Link>
    );
  }

  return <div className={toneClass}>{body}</div>;
}

/**
 * A live queue. These are counted right now rather than over a period, and
 * the heading says so, so an old report is never confused with something
 * that happened this week.
 */
export function AdminQueue({
  title,
  description,
  emptyMessage,
  href,
  items,
  showKind = false,
  overdueLabel = "Overdue",
}: {
  title: string;
  description: string;
  emptyMessage: string;
  href: string;
  items: Array<{
    id: string;
    title: string;
    detail: string;
    ageDays: number;
    overdue: boolean;
    href: string;
    kind: string;
  }>;
  showKind?: boolean;
  overdueLabel?: string;
}) {
  return (
    <section className="rounded-surface border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold">{title}</h2>
            <span className="rounded-full border border-line-strong px-2.5 py-0.5 text-[11px] font-bold text-muted">
              Open now
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        {items.length > 0 ? (
          <Link
            href={href}
            className="text-sm font-bold text-primary underline underline-offset-4"
          >
            Open the queue
          </Link>
        ) : null}
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-control border border-line bg-slate-100 p-4 text-sm text-muted">
          {emptyMessage}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={`${item.kind}-${item.id}`}>
              <Link
                href={item.href}
                className="flex items-start justify-between gap-3 rounded-control border border-line px-4 py-3 text-sm hover:bg-info-bg"
                style={{ textDecoration: "none" }}
              >
                <div className="min-w-0">
                  <p className="font-bold text-foreground">
                    {showKind ? (
                      <span className="mr-2 rounded-full border border-line-strong px-2 py-0.5 text-[11px] font-bold text-muted">
                        {item.kind === "report" ? "Report" : "Job"}
                      </span>
                    ) : null}
                    {item.title}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-muted">{item.detail}</p>
                </div>
                <span className="shrink-0 text-right">
                  <span
                    className={`block text-xs font-bold ${
                      item.overdue ? "text-danger-fg" : "text-muted"
                    }`}
                  >
                    {item.ageDays === 0
                      ? "Today"
                      : `${item.ageDays}d waiting`}
                  </span>
                  {item.overdue ? (
                    <span className="mt-1 inline-block rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">
                      {overdueLabel}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * A table of figures, used for the coverage breakdowns.
 */
export function AdminTable({
  caption,
  headers,
  rows,
  emptyMessage,
  minWidth = 520,
}: {
  caption: string;
  headers: string[];
  rows: Array<Array<{ value: string | number; emphasis?: boolean }>>;
  emptyMessage: string;
  minWidth?: number;
}) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table
        className="w-full border-collapse text-sm"
        style={{ minWidth }}
      >
        <caption className="pb-3 text-left text-sm font-bold">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left">
            {headers.map((header, index) => (
              <th
                key={header}
                scope="col"
                className={`py-2 pr-4 text-xs font-bold uppercase tracking-wide text-muted ${
                  index === 0 ? "text-left" : "text-right"
                }`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="py-4 text-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-line last:border-0">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={`py-2.5 pr-4 ${
                      cellIndex === 0
                        ? "font-bold text-foreground"
                        : "text-right tabular-nums"
                    }`}
                  >
                    {cell.value}
                    {cell.emphasis ? (
                      <span className="ml-1 text-[11px] font-bold text-danger-fg">
                        gap
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
