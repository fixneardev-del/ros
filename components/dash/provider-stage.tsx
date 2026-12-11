import Link from "next/link";
import {
  CheckCircle2,
  CircleDashed,
  Clock3,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { StatusBadge } from "@/components/mend/status-badge";
import { ButtonLink } from "@/components/ui/button";

export type ProviderStage =
  | "not_applied"
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

const stages: { key: ProviderStage; label: string }[] = [
  { key: "not_applied", label: "Applied" },
  { key: "pending", label: "Under review" },
  { key: "approved", label: "Live" },
];

const stageIndex: Record<ProviderStage, number> = {
  not_applied: 0,
  pending: 1,
  approved: 2,
  rejected: 1,
  suspended: 2,
};

/**
 * Where a provider is in the process of offering services on ROS. It is shown
 * at the top of the provider dashboard so the current state is never a
 * guess.
 */
export function StageTracker({ stage }: { stage: ProviderStage }) {
  const current = stageIndex[stage];

  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Application progress">
      {stages.map((item, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <li key={item.key} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                active
                  ? "border-primary bg-info-bg text-info-fg"
                  : done
                    ? "border-line-strong bg-surface text-foreground"
                    : "border-line bg-surface text-muted"
              }`}
              aria-current={active ? "step" : undefined}
            >
              {done ? (
                <CheckCircle2 className="size-3.5" aria-hidden />
              ) : active ? (
                <Clock3 className="size-3.5" aria-hidden />
              ) : (
                <CircleDashed className="size-3.5" aria-hidden />
              )}
              {item.label}
            </span>
            {index < stages.length - 1 ? (
              <span className="text-muted" aria-hidden>
                →
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The screen shown when a provider is not live yet, or has never applied.
 * Each stage says what is happening and what the provider can do next.
 */
export function ProviderStagePanel({
  stage,
  needsMoreInfoNote,
  rejectionReason,
  reviewTurnaround = "2 working days",
}: {
  stage: ProviderStage;
  needsMoreInfoNote?: string | null;
  rejectionReason?: string | null;
  reviewTurnaround?: string;
}) {
  if (stage === "not_applied") {
    return (
      <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
        <StageTracker stage={stage} />
        <h2 className="mt-5 text-xl font-bold">You are not offering services yet</h2>
        <p className="mt-2 text-sm text-muted">
          Applying takes a couple of minutes. You need your details, the
          services you offer and the areas you cover.
        </p>

        <ol className="mt-5 space-y-3 text-sm">
          <li className="flex items-start gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-info-bg text-xs font-bold text-info-fg">
              1
            </span>
            <span className="text-muted">
              Tell us who you are and how you work as a{" "}
              <span className="font-bold text-foreground">individual</span>,{" "}
              <span className="font-bold text-foreground">sole trader</span> or{" "}
              <span className="font-bold text-foreground">business</span>.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-info-bg text-xs font-bold text-info-fg">
              2
            </span>
            <span className="text-muted">
              Choose the <span className="font-bold text-foreground">services</span> you
              offer and the <span className="font-bold text-foreground">postcode
              areas</span> you cover.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-info-bg text-xs font-bold text-info-fg">
              3
            </span>
            <span className="text-muted">
              An admin checks the application. You will see it here when it is
              approved.
            </span>
          </li>
        </ol>

        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/provide/apply">Apply to offer services</ButtonLink>
          <ButtonLink href="/search" variant="secondary">
            See what is being asked for
          </ButtonLink>
        </div>
      </section>
    );
  }

  if (stage === "pending") {
    return (
      <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
        <StageTracker stage={stage} />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">Application under review</h2>
          <StatusBadge kind="provider" status="pending" />
        </div>
        <p className="mt-2 text-sm text-muted">
          We have your application and an admin is checking it. We usually
          reply within {reviewTurnaround}. You will get an email and a message
          on this dashboard when there is a decision.
        </p>

        <div className="mt-5 rounded-control border border-line bg-slate-100 p-4 text-sm">
          <p className="font-bold text-foreground">What you can do while you wait</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
            <li>Add photos of your work so your profile looks credible.</li>
            <li>Check the services and areas you selected are right.</li>
            <li>Post a job as a customer if you need help yourself.</li>
          </ul>
        </div>

        {needsMoreInfoNote ? (
          <p className="mt-4 rounded-control bg-warning-bg p-3 text-sm text-warning-fg">
            Admin note: {needsMoreInfoNote}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="#profile"
            className="inline-flex min-h-10 items-center text-sm font-bold text-primary underline underline-offset-4"
          >
            Check my details
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-10 items-center text-sm font-bold text-primary underline underline-offset-4"
          >
            Contact the ROS team
          </Link>
        </div>
      </section>
    );
  }

  if (stage === "rejected") {
    return (
      <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
        <StageTracker stage={stage} />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">Your application was not approved</h2>
          <StatusBadge kind="provider" status="rejected" />
        </div>
        <p className="mt-2 text-sm text-muted">
          We could not approve this application. Read the reason below. If you
          think this is a mistake, contact the ROS team and we will look again.
        </p>

        {rejectionReason ? (
          <p className="mt-4 rounded-control bg-danger-bg p-3 text-sm text-danger-fg">
            Reason: {rejectionReason}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-primary underline underline-offset-4"
          >
            <Mail className="size-4" aria-hidden />
            Contact the ROS team
          </Link>
          <ButtonLink href="/provide/apply" variant="secondary">
            Apply again
          </ButtonLink>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
      <StageTracker stage={stage} />
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">Your profile is suspended</h2>
        <StatusBadge kind="provider" status="suspended" />
      </div>
      <p className="mt-2 flex items-start gap-2 text-sm text-muted">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-danger-fg" aria-hidden />
        You cannot send new offers while your profile is suspended. Existing
        jobs are not affected.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href="/contact"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-primary underline underline-offset-4"
        >
          <Mail className="size-4" aria-hidden />
          Contact the ROS team to resolve this
        </Link>
      </div>
    </section>
  );
}
