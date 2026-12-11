import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  History,
  Pin,
  PinOff,
  Trash2,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import {
  getAllCommunityPosts,
  getCommunityModerationLog,
  getCommunityMonitoring,
} from "@/lib/data/community";
import { communityKindLabels, type CommunityKind } from "@/lib/schemas/community";
import {
  deleteCommunityPost,
  hideCommunityPost,
  pinCommunityPost,
  showCommunityPost,
  unpinCommunityPost,
} from "@/lib/actions/community";
import { AdminStat, AdminTable } from "@/components/dash/admin-widgets";
import { ActionForm } from "@/components/forms/action-form";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin community" };

type SearchParams = Promise<{ filter?: string }>;

const kindTones: Record<CommunityKind, string> = {
  question: "bg-info-bg text-info-fg",
  tip: "bg-warning-bg text-warning-fg",
  experience: "bg-slate-100 text-muted",
};

const filters = [
  { value: "", label: "All posts" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
  { value: "reported", label: "Reported" },
  { value: "pinned", label: "Pinned" },
];

async function CommunityAdminContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  await requireAdmin();
  const filter = params.filter ?? "";

  const [posts, monitoring, log] = await Promise.all([
    getAllCommunityPosts(),
    getCommunityMonitoring(),
    getCommunityModerationLog(),
  ]);

  const visible = posts.filter((post) => !post.is_hidden);
  const hidden = posts.filter((post) => post.is_hidden);
  const reported = posts.filter((post) => post.report_count > 0);

  const shown =
    filter === "visible"
      ? visible
      : filter === "hidden"
        ? hidden
        : filter === "reported"
          ? reported
          : filter === "pinned"
            ? posts.filter((post) => post.is_pinned)
            : posts;

  return (
    <div>
      <div>
        <p className="dash-kicker">Admin</p>
        <h1 className="mt-2">Community</h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          See what the community is doing, and moderate it. A post can be
          hidden, pinned to the top of the feed, or removed entirely. Every
          action is recorded.
        </p>
      </div>

      {/* Monitoring */}
      <section className="mt-8">
        <h2>How the community is doing</h2>
        <p className="mt-1 text-sm text-muted">
          Live counts, taken right now. Test records are not excluded from
          the community, because a test post is still a post.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStat
            label="Posts in total"
            value={monitoring.total}
            detail={`${monitoring.thisWeek} in the last 7 days, ${monitoring.thisMonth} in the last 30`}
          />
          <AdminStat
            label="Visible in the feed"
            value={visible.length}
            detail={`${monitoring.hidden} hidden by an admin`}
            tone={monitoring.hidden > 0 ? "warn" : "good"}
          />
          <AdminStat
            label="Pinned to the top"
            value={monitoring.pinned}
            detail="Pinned posts stay above the rest of the feed"
          />
          <AdminStat
            label="Reported and open"
            value={monitoring.reported}
            detail={
              monitoring.reported === 0
                ? "Nothing has been reported"
                : "Needs a decision from an admin"
            }
            tone={monitoring.reported > 0 ? "bad" : "good"}
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="rounded-surface border border-line bg-surface p-5">
            <AdminTable
              caption="By type"
              headers={["Type", "Posts"]}
              minWidth={220}
              rows={monitoring.byKind.map((row) => [
                { value: communityKindLabels[row.name as CommunityKind] ?? row.name },
                { value: row.count },
              ])}
              emptyMessage="No posts yet."
            />
          </div>

          <div className="rounded-surface border border-line bg-surface p-5">
            <AdminTable
              caption="By area"
              headers={["District", "Posts"]}
              minWidth={220}
              rows={monitoring.byDistrict.map((row) => [
                { value: row.name },
                { value: row.count },
              ])}
              emptyMessage="No posts have an area yet."
            />
          </div>

          <div className="rounded-surface border border-line bg-surface p-5">
            <p className="text-sm font-bold">Most active members</p>
            {monitoring.topAuthors.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm">
                {monitoring.topAuthors.map((author) => (
                  <li
                    key={author.author_id}
                    className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0"
                  >
                    <span className="flex items-center gap-2 text-foreground">
                      <Users className="size-3.5 text-muted" aria-hidden />
                      {author.name}
                    </span>
                    <span className="font-bold tabular-nums">{author.posts}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Nobody has posted yet.</p>
            )}
            {monitoring.busiestDay ? (
              <p className="mt-4 rounded-control border border-line bg-slate-100 p-3 text-sm text-muted">
                Busiest day so far:{" "}
                <span className="font-bold text-foreground">
                  {monitoring.busiestDay.label}
                </span>{" "}
                with {monitoring.busiestDay.count} post
                {monitoring.busiestDay.count === 1 ? "" : "s"}.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Reported */}
      {reported.length > 0 ? (
        <section className="mt-8">
          <h2 className="flex items-center gap-2">
            <AlertTriangle className="size-5 text-danger-fg" aria-hidden />
            Reported posts
          </h2>
          <p className="mt-1 text-sm text-muted">
            Someone has asked an admin to look at these.
          </p>
          <div className="mt-4 space-y-3">
            {reported.map((post) => (
              <article
                key={post.id}
                className="rounded-surface border border-danger bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold">{post.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {post.author?.full_name ?? "ROS member"} ·{" "}
                      {formatDate(post.created_at)}
                    </p>
                  </div>
                  <span className="rounded-full bg-danger-bg px-3 py-1 text-xs font-bold text-danger-fg">
                    {post.report_count} report{post.report_count === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-muted">
                  {post.body}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <ActionForm
                    action={hideCommunityPost}
                    fields={{ id: post.id }}
                    label="Hide it"
                    variant="secondary"
                    confirmMessage="Hide this post from the community feed?"
                    successMessage="Post hidden."
                  />
                  <ActionForm
                    action={deleteCommunityPost}
                    fields={{ id: post.id }}
                    label="Remove it"
                    variant="destructive"
                    confirmMessage="Remove this post for good? The record of the removal is kept."
                    successMessage="Post removed."
                  />
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* Every post */}
      <section className="mt-8">
        <h2>Every post</h2>
        <p className="mt-1 text-sm text-muted">
          {posts.length} post{posts.length === 1 ? "" : "s"}, including the
          hidden ones. Pinned posts appear first in the public feed.
        </p>

        <nav aria-label="Filter community posts" className="dash-pills mt-4">
          {filters.map((option) => (
            <Link
              key={option.value || "all"}
              href={option.value ? `/admin/community?filter=${option.value}` : "/admin/community"}
              aria-current={filter === option.value ? "page" : undefined}
            >
              {option.label}
              {option.value === "hidden" && hidden.length > 0
                ? ` (${hidden.length})`
                : ""}
              {option.value === "reported" && reported.length > 0
                ? ` (${reported.length})`
                : ""}
            </Link>
          ))}
        </nav>

        {shown.length > 0 ? (
          <div className="mt-4 space-y-4">
            {shown.map((post) => (
              <article
                key={post.id}
                className={`rounded-surface border bg-surface p-5 ${
                  post.is_hidden ? "border-line-strong" : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{post.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${kindTones[post.kind]}`}
                      >
                        {communityKindLabels[post.kind]}
                      </span>
                      {post.is_pinned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-info-bg px-2.5 py-0.5 text-[11px] font-bold text-info-fg">
                          <Pin className="size-3" aria-hidden />
                          Pinned
                        </span>
                      ) : null}
                      {post.is_hidden ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-muted">
                          Hidden
                        </span>
                      ) : null}
                      {post.report_count > 0 ? (
                        <span className="rounded-full bg-danger-bg px-2.5 py-0.5 text-[11px] font-bold text-danger-fg">
                          {post.report_count} reported
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {post.author?.full_name ?? "ROS member"} ·{" "}
                      {formatDate(post.created_at)}
                      {post.district ? ` · ${post.district}` : ""}
                    </p>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">
                  {post.body}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {post.is_hidden ? (
                    <ActionForm
                      action={showCommunityPost}
                      fields={{ id: post.id }}
                      label="Put it back"
                      variant="secondary"
                      successMessage="Post is visible again."
                    />
                  ) : (
                    <ActionForm
                      action={hideCommunityPost}
                      fields={{ id: post.id }}
                      label="Hide it"
                      variant="secondary"
                      confirmMessage="Hide this post from the community feed?"
                      successMessage="Post hidden."
                    />
                  )}

                  {post.is_pinned ? (
                    <ActionForm
                      action={unpinCommunityPost}
                      fields={{ id: post.id }}
                      label="Unpin it"
                      variant="secondary"
                      successMessage="Post unpinned."
                    />
                  ) : (
                    <ActionForm
                      action={pinCommunityPost}
                      fields={{ id: post.id }}
                      label="Pin to the top"
                      variant="secondary"
                      successMessage="Post pinned."
                    />
                  )}

                  <ActionForm
                    action={deleteCommunityPost}
                    fields={{ id: post.id }}
                    label="Remove it"
                    variant="destructive"
                    confirmMessage="Remove this post for good? The record of the removal is kept."
                    successMessage="Post removed."
                  />
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
            {filter
              ? "No posts match this filter."
              : "No posts yet. They will appear here as people post."}
          </p>
        )}
      </section>

      {/* The moderation log */}
      <section className="mt-8">
        <h2 className="flex items-center gap-2">
          <History className="size-5 text-primary" aria-hidden />
          Moderation log
        </h2>
        <p className="mt-1 text-sm text-muted">
          What has been done to the community, by whom and when.
        </p>

        {log.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-surface border border-line bg-surface">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">
                    When
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">
                    Who
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">
                    What
                  </th>
                  <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted">
                    Why
                  </th>
                </tr>
              </thead>
              <tbody>
                {log.map((entry) => (
                  <tr key={entry.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {formatDate(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-bold text-foreground">
                      {entry.actorName}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <span className="inline-flex items-center gap-1.5">
                        {entry.action === "hidden" ? (
                          <EyeOff className="size-3.5" aria-hidden />
                        ) : entry.action === "shown" ? (
                          <Eye className="size-3.5" aria-hidden />
                        ) : entry.action === "pinned" ? (
                          <Pin className="size-3.5" aria-hidden />
                        ) : entry.action === "unpinned" ? (
                          <PinOff className="size-3.5" aria-hidden />
                        ) : (
                          <Trash2 className="size-3.5" aria-hidden />
                        )}
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {entry.reason ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 rounded-surface border border-line bg-surface p-5 text-muted">
            Nothing has been moderated yet.
          </p>
        )}
      </section>
    </div>
  );
}

export default function AdminCommunityPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <CommunityAdminContent searchParams={searchParams} />
    </Suspense>
  );
}
