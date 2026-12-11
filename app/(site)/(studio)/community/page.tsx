import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Lightbulb,
  MapPin,
  MessageCircleQuestion,
  Pin,
  Sparkles,
  Users,
} from "lucide-react";
import { getSessionContext } from "@/lib/permissions";
import { getCommunityPostCounts, getCommunityPosts } from "@/lib/data/community";
import { communityKindLabels, type CommunityKind } from "@/lib/schemas/community";
import { CommunityPostForm } from "@/components/forms/community-form";
import { ReportForm } from "@/components/forms/report-form";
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
  question: "bg-[#dcf4f1] text-[#173b36]",
  tip: "bg-[#fff2c4] text-[#7a5a00]",
  experience: "bg-[#f4efe6] text-[#565b58]",
};

const guidelines = [
  "Be useful and kind. Ask a clear question.",
  "Do not post personal details or anyone’s phone number.",
  "No adverts for other companies.",
  "Report a post and the ROS team will review it.",
];

async function CommunityContent() {
  const [posts, counts, context] = await Promise.all([
    getCommunityPosts(),
    getCommunityPostCounts(),
    getSessionContext(),
  ]);

  const signedIn = Boolean(context.user);

  return (
    <div className="ros-landing">
      {/* Hero */}
      <section
        className="border-b"
        style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}
      >
        <div className="wrap" style={{ paddingBlock: "56px 48px" }}>
          <div
            style={{
              maxWidth: 720,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <span className="pill" style={{ alignSelf: "flex-start" }}>
              Community
            </span>
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(30px, 4.4vw, 46px)",
                fontWeight: 800,
                letterSpacing: "-0.028em",
                lineHeight: 1.08,
              }}
            >
              Talk about jobs, ask for advice, share what you know
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: 16,
                lineHeight: 1.6,
                color: "var(--color-muted)",
                maxWidth: "62ch",
              }}
            >
              A place for people in the West End to ask a DIY question, share a
              tip, or talk through how a job went — even if you never hire
              anyone.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 6,
              }}
            >
              <Link href="/post-job" className="btn btn-primary">
                Post a job
              </Link>
              <Link href="/search" className="btn btn-outline">
                Find local help
              </Link>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px 22px",
                marginTop: 8,
                fontSize: 13,
                color: "var(--color-muted)",
              }}
            >
              <span className="inline-flex items-center gap-2">
                <span
                  className="grid h-7 w-7 place-items-center rounded-full"
                  style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}
                >
                  <MessageCircleQuestion className="h-3.5 w-3.5" />
                </span>
                {counts.question} question{counts.question === 1 ? "" : "s"}
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="grid h-7 w-7 place-items-center rounded-full"
                  style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                </span>
                {counts.tip} tip{counts.tip === 1 ? "" : "s"}
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="grid h-7 w-7 place-items-center rounded-full"
                  style={{ background: "var(--color-mint-soft)", color: "var(--color-forest)" }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                {counts.experience} experience{counts.experience === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* The feed */}
      <section
        className="border-b"
        style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}
      >
        <div className="wrap" style={{ paddingBlock: "48px 56px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div>
              <span className="pill">Latest posts</span>
              <h2
                style={{
                  margin: "14px 0 0",
                  fontSize: "clamp(22px, 3vw, 30px)",
                  fontWeight: 800,
                  letterSpacing: "-0.028em",
                  lineHeight: 1.1,
                }}
              >
                What people are talking about
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "var(--color-muted)" }}>
              {posts.length} post{posts.length === 1 ? "" : "s"}
            </p>
          </div>

          {posts.length > 0 ? (
            <div
              style={{
                display: "grid",
                gap: 16,
                marginTop: 28,
                gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 340px), 1fr))",
              }}
            >
              {posts.map((post) => {
                const Icon = kindIcons[post.kind];

                return (
                  <article
                    key={post.id}
                    style={{
                      background: "var(--color-cream)",
                      border: "1px solid var(--color-line)",
                      borderRadius: 18,
                      padding: 22,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${kindTones[post.kind]}`}
                      >
                        <Icon className="size-3.5" aria-hidden />
                        {communityKindLabels[post.kind]}
                      </span>
                      {post.postcode_district ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold"
                          style={{
                            borderColor: "var(--color-line-strong)",
                            color: "var(--color-muted)",
                          }}
                        >
                          <MapPin className="size-3" aria-hidden />
                          {post.postcode_district}
                        </span>
                      ) : null}
                    </div>

                    <h3
                      style={{
                        margin: 0,
                        fontSize: 18,
                        fontWeight: 800,
                        letterSpacing: "-0.02em",
                        lineHeight: 1.25,
                      }}
                    >
                      {post.title}
                    </h3>

                    <p
                      style={{
                        margin: 0,
                        fontSize: 14.5,
                        lineHeight: 1.6,
                        color: "var(--color-muted)",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {post.body}
                    </p>

                    <p
                      style={{
                        margin: "auto 0 0",
                        paddingTop: 12,
                        borderTop: "1px solid var(--color-line)",
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "var(--color-muted)",
                      }}
                    >
                      {post.author?.full_name ?? "ROS member"} ·{" "}
                      {formatDate(post.created_at)}
                    </p>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                      {post.is_pinned ? (
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-bold"
                          style={{ color: "var(--color-forest)" }}
                        >
                          <Pin className="size-3.5" aria-hidden />
                          Pinned by an admin
                        </span>
                      ) : null}
                      <ReportForm
                        targetType="community_post"
                        targetId={post.id}
                        label="post"
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                marginTop: 28,
                padding: 32,
                borderRadius: 18,
                border: "1px dashed var(--color-line-strong)",
                background: "var(--color-cream)",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                }}
              >
                No posts yet
              </p>
              <p
                style={{
                  margin: "8px auto 0",
                  maxWidth: "46ch",
                  fontSize: 14.5,
                  lineHeight: 1.6,
                  color: "var(--color-muted)",
                }}
              >
                Be the first to ask a question or share a tip with the
                community.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Write a post, and the guidelines */}
      <section
        className="border-b"
        style={{ borderColor: "var(--color-line)", background: "var(--color-cream)" }}
      >
        <div className="wrap" style={{ paddingBlock: "48px 56px" }}>
          <div
            style={{
              display: "grid",
              gap: 24,
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
              alignItems: "start",
            }}
          >
            <div
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-line)",
                borderRadius: 18,
                padding: 26,
                boxShadow: "0 10px 30px -22px rgb(28 30 29 / .35)",
              }}
            >
              <span className="pill">
                <Users className="size-3.5" aria-hidden />
                {signedIn ? "Post to the community" : "Join the conversation"}
              </span>

              <h2
                style={{
                  margin: "16px 0 0",
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "-0.024em",
                  lineHeight: 1.15,
                }}
              >
                {signedIn
                  ? "Ask a question or share a tip"
                  : "You do not need an account to read this"}
              </h2>

              <p
                style={{
                  margin: "10px 0 0",
                  fontSize: 14.5,
                  lineHeight: 1.6,
                  color: "var(--color-muted)",
                }}
              >
                {signedIn
                  ? "Tell the community what happened, or what you would like advice on. An account is needed so people know who they are talking to."
                  : "Anyone can read every post. To post, sign in — it is free and takes a moment."}
              </p>

              {signedIn ? (
                <div style={{ marginTop: 20 }}>
                  <CommunityPostForm />
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                    marginTop: 20,
                  }}
                >
                  <Link href="/login?next=%2Fcommunity" className="btn btn-primary">
                    Sign in to post
                  </Link>
                  <Link href="/register" className="btn btn-outline">
                    Create an account
                  </Link>
                </div>
              )}
            </div>

            <div
              style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-line)",
                borderRadius: 18,
                padding: 26,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                }}
              >
                Community guidelines
              </h2>

              <ul
                style={{
                  margin: "14px 0 0",
                  padding: "0 0 0 20px",
                  display: "grid",
                  gap: 8,
                  fontSize: 14.5,
                  lineHeight: 1.55,
                  color: "var(--color-muted)",
                }}
              >
                {guidelines.map((guideline) => (
                  <li key={guideline}>{guideline}</li>
                ))}
              </ul>

              <p
                style={{
                  margin: "16px 0 0",
                  paddingTop: 14,
                  borderTop: "1px solid var(--color-line)",
                  fontSize: 13,
                  color: "var(--color-muted)",
                }}
              >
                Posts are visible to everyone. Please do not include phone
                numbers, addresses or anything else personal.
              </p>

              <div style={{ marginTop: 14 }}>
                <Link
                  href="/contact"
                  className="font-bold"
                  style={{
                    color: "var(--color-forest)",
                    textDecoration: "underline",
                    textUnderlineOffset: 4,
                  }}
                >
                  Report a post
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function CommunityPage() {
  return (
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
  );
}
