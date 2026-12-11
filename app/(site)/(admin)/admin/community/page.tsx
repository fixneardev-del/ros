import { Suspense } from "react";
import type { Metadata } from "next";
import { Eye, EyeOff } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getAllCommunityPosts } from "@/lib/data/community";
import { communityKindLabels } from "@/lib/schemas/community";
import { setCommunityPostHidden } from "@/lib/actions/community";
import { ActionForm } from "@/components/forms/action-form";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin community" };

async function CommunityAdminContent() {
  await requireAdmin();
  const posts = await getAllCommunityPosts();

  return (
    <div>
      <div>
        <p className="dash-kicker">Admin</p>
        <h1 className="mt-2">Community</h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          Review what people have posted. Hide anything that breaks the
          guidelines, and show it again if the decision was wrong.
        </p>
      </div>

      {posts.length > 0 ? (
        <div className="mt-6 space-y-4">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-surface border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-line-strong px-3 py-1 text-xs font-bold">
                      {communityKindLabels[post.kind]}
                    </span>
                    {post.is_hidden ? (
                      <span className="rounded-full bg-danger-bg px-3 py-1 text-xs font-bold text-danger-fg">
                        Hidden
                      </span>
                    ) : (
                      <span className="rounded-full bg-success-bg px-3 py-1 text-xs font-bold text-success-fg">
                        Visible
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2">{post.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {post.author?.full_name ?? "ROS member"} ·{" "}
                    {formatDate(post.created_at)}
                    {post.postcode_district ? ` · ${post.postcode_district}` : ""}
                  </p>
                </div>
                <ActionForm
                  action={setCommunityPostHidden}
                  fields={{ id: post.id, hidden: post.is_hidden ? "false" : "true" }}
                  label={post.is_hidden ? "Show post" : "Hide post"}
                  variant={post.is_hidden ? "secondary" : "primary"}
                  confirmMessage={
                    post.is_hidden
                      ? "Show this post publicly again?"
                      : "Hide this post from the community?"
                  }
                  successMessage={post.is_hidden ? "Post is visible again." : "Post hidden."}
                />
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">
                {post.body}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-muted">
          No community posts yet. They will appear here as people post.
        </p>
      )}

      <p className="mt-8 flex items-center gap-2 text-xs text-muted">
        <Eye className="size-3.5" aria-hidden />
        Hidden posts stay in the database so they can be restored.
        <EyeOff className="size-3.5" aria-hidden />
      </p>
    </div>
  );
}

export default function AdminCommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <CommunityAdminContent />
    </Suspense>
  );
}
