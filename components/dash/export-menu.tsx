import type { ReactNode } from "react";

/**
 * The export buttons, in one place.
 *
 * Each one says what the file contains and whether it is the whole list or
 * the filtered view, because "Export wait list" told an admin nothing about
 * what they would actually get.
 */
export function ExportMenu({
  note,
  children,
}: {
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-surface border border-line bg-surface p-5">
      <h2 className="font-bold">Export data</h2>
      <p className="mt-1 text-sm text-muted">
        {note ??
          "Download a spreadsheet of the data behind the dashboard. Every download is recorded in the audit history."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

export function ExportButton({
  href,
  label,
  description,
}: {
  href: string;
  label: string;
  description: string;
}) {
  return (
    <a
      href={href}
      className="inline-flex min-h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-sm font-bold text-foreground hover:bg-info-bg"
      title={description}
    >
      {label}
    </a>
  );
}

/**
 * A single export, with the sentence that says what the file contains.
 */
export function ExportLink({
  href,
  label,
  what,
  fields,
}: {
  href: string;
  label: string;
  what: string;
  fields: string;
}) {
  return (
    <div className="rounded-control border border-line bg-slate-100 p-4">
      <p className="text-sm font-bold text-foreground">{label}</p>
      <p className="mt-1 text-sm text-muted">{what}</p>
      <p className="mt-1 text-xs text-muted">Columns: {fields}</p>
      {/* A plain anchor, so the file downloads rather than routing. */}
      <a
        href={href}
        className="mt-3 inline-flex min-h-10 items-center rounded-control border border-line-strong bg-surface px-4 text-sm font-bold text-foreground hover:bg-info-bg"
      >
        Download
      </a>
    </div>
  );
}
