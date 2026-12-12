import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, MessageSquare } from "lucide-react";
import { AuthShell } from "@/components/mend/auth-shell";
import { AuthErrorCleaner } from "@/components/forms/auth-error-cleaner";
import { LoginForm } from "@/components/forms/auth-forms";
import { safeNextPath } from "@/lib/next-path";

export const metadata: Metadata = { title: "Log in" };

type SearchParams = Promise<{
  next?: string;
  registered?: string;
  error?: string;
}>;

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  // The raw requested path is passed through, empty when there is none. The
  // sign-in action decides the landing page from the role, so it needs to be
  // able to tell "no destination" from "the account page".
  const next = params.next ? safeNextPath(params.next) : "";

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in to ROS"
      description="Log in to post a job, manage your offers, and keep track of your conversations in one place."
      footer={
        <>
          New here?{" "}
          <Link
            href={
              next ? `/register?next=${encodeURIComponent(next)}` : "/register"
            }
            className="font-bold text-primary underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <AuthErrorCleaner />
      {params.registered ? (
        <p
          role="status"
          className="mb-4 bg-success-bg p-4 text-sm font-bold text-success-fg"
        >
          Your account is created. Check your email if confirmation is required,
          then log in.
        </p>
      ) : null}
      {params.error ? (
        <p
          role="alert"
          className="mb-4 bg-danger-bg p-4 text-sm font-bold text-danger-fg"
        >
          We could not complete that sign-in. Try again or request a new link.
        </p>
      ) : null}
      <LoginForm next={next} />

      <div className="mt-6 rounded-control border border-line bg-slate-100 p-4 text-sm">
        <p className="font-bold text-foreground">
          You do not need an account to look around
        </p>
        <p className="mt-1 text-muted">
          Anyone can browse local providers, read the community and read our
          guidance. An account is only needed to post a job, send an offer or
          use your dashboard.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 font-bold text-primary underline underline-offset-4"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
            Find local help
          </Link>
          <Link
            href="/community"
            className="inline-flex items-center gap-1.5 font-bold text-primary underline underline-offset-4"
          >
            <MessageSquare className="size-4" aria-hidden="true" />
            Visit the community
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-12">
          <div className="h-96 rounded-surface bg-slate-100" aria-hidden />
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
