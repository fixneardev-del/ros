import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Lightbulb, MessageCircleQuestion, Sparkles } from "lucide-react";
import { getSessionContext } from "@/lib/permissions";
import { getCommunityPostCounts, getCommunityPosts } from "@/lib/data/community";
import { communityKindLabels, type CommunityKind } from "@/lib/schemas/community";
import { CommunityPostForm } from "@/components/forms/community-form";
import { EmptyState, StitchLine } from "@/components/mend/tag";
import { ButtonLink } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Ask questions, share DIY tips and talk about local repair jobs with other people in Glasgow's West End.",
};

const kindIcons: Record<CommunityKind, typeof MessageCircleQuestion> = {
  question: MessageCircleQuestion,
  tip: Lightbulb,
  experience: Sparkles,
};

const kindTones: Record<CommunityKind, string> = {
  question: "bg-info-bg text-info-fg",
  tip: "bg-success-bg text-success-fg",
  experience: "bg-warning-bg text-warning-fg",
};

async function CommunityContent() {
  const [posts, counts, context] = await Promise.all([
    getCommunityPosts(),
    getCommunityPostCounts(),
    getSessionContext(),
  ]);

  const signedIn = Boolean(context.user);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Community</p>
          <h1 className="mt-2">Talk about jobs, ask for advice, share what you know</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            A place for people in the West End to ask a DIY question, share a
            tip, or talk through how a job went — even if you never hire
            anyone.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/search" variant="secondary">
            Find local help
          </ButtonLink>
          <ButtonLink href="/post-job">Post a job</ButtonLink>
        </div>
      </div>

      <StitchLine className="mt-6 w-24" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Latest posts</h2>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full border border-line-strong bg-surface px-3 py-1 font-bold">
                {counts.question} question{counts.question === 1 ? "" : "s"}
              </span>
              <span className="rounded-full border border-line-strong bg-surface px-3 py-1 font-bold">
                {counts.tip} tip{counts.tip === 1 ? "" : "s"}
              </span>
              <span className="rounded-full border border-line-strong bg-surface px-3 py-1 font-bold">
                {counts.experience} experience{counts.experience === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          {posts.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {posts.map((post) => {
                const Icon = kindIcons[post.kind];
                return (
                  <li
                    key={post.id}
                    className="rounded-surface border border-line bg-surface p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${kindTones[post.kind]}`}
                      >
                        <Icon className="size-3.5" aria-hidden />
                        {communityKindLabels[post.kind]}
                      </span>
                      {post.postcode_district ? (
                        <span className="rounded-full border border-line-strong px-3 py-1 text-xs font-bold text-muted">
                          {post.postcode_district}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-foreground">
                      {post.title}
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">
                      {post.body}
                    </p>
                    <p className="mt-3 text-xs font-bold text-muted">
                      {post.author?.full_name ?? "ROS member"} ·{" "}
                      {formatDate(post.created_at)}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No posts yet"
                description="Be the first to ask a question or share a tip with the community."
              />
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-surface border border-line bg-surface p-5">
            <h2 className="font-bold">
              {signedIn ? "Post to the community" : "Join the conversation"}
            </h2>

            {signedIn ? (
              <>
                <p className="mt-1 text-sm text-muted">
                  Ask a question, share a tip, or tell people how your job went.
                </p>
                <div className="mt-4">
                  <CommunityPostForm />
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted">
                  You can read every post without an account. To post, sign in —
                  it is free and takes a moment.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink href="/login?next=%2Fcommunity">Sign in to post</ButtonLink>
                  <ButtonLink href="/register" variant="secondary">
                    Create an account
                  </ButtonLink>
                </div>
                <p className="mt-4 text-xs text-muted">
                  Postings are visible to everyone. Please do not include phone
                  numbers, addresses or anything else personal.
                </p>
              </>
            )}
          </div>

          <div className="rounded-surface border border-line bg-surface p-5 text-sm">
            <p className="font-bold">Community guidelines</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              <li>Be useful and kind. Ask a clear question.</li>
              <li>Do not post personal details or anyone&apos;s phone number.</li>
              <li>No adverts for other companies.</li>
              <li>Report a post and the ROS team will review it.</li>
            </ul>
            <Link
              href="/contact"
              className="mt-3 inline-block font-bold text-primary underline underline-offset-4"
            >
              Report a post
            </Link>
          </div>

          <div className="rounded-surface border border-line bg-surface p-5 text-sm">
            <p className="font-bold">Need someone to do the job?</p>
            <p className="mt-1 text-muted">
              Post a job on ROS and approved local providers can send you
              offers. It is free for customers.
            </p>
            <div className="mt-3">
              <ButtonLink href="/post-job">Post a job</ButtonLink>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <div className="studio-page">
      <Suspense
        fallback={
          <div className="space-y-4" aria-hidden>
            <div className="h-12 w-72 rounded bg-slate-100" />
            <div className="h-64 rounded-surface bg-slate-100" />
          </div>
        }
      >
        <CommunityContent />
      </Suspense>
    </div>
  );
}
