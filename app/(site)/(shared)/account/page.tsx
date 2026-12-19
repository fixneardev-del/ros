import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import {
  canSwitchDashboard,
  canUseCustomerDashboard,
  canUseProviderDashboard,
  dashboardRole,
  hasProviderApplication,
  requireUser,
} from "@/lib/permissions";
import { switchDashboard } from "@/lib/actions/account";
import { signOut } from "@/lib/actions/auth";
import { AccountForm, PasswordForm } from "@/components/forms/account-forms";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "My account" };

type SearchParams = Promise<{ applied?: string; error?: string; password?: string }>;

function initials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "You";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return (parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("") || "Y"
  ).toUpperCase();
}

async function AccountContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const context = await requireUser("/account");
  const role = dashboardRole(context);
  const canSwitch = canSwitchDashboard(context);
  const switchTarget = role === "provider" ? "customer" : "provider";
  // What this account may open, as opposed to which dashboard it is in.
  const canUseCustomer = canUseCustomerDashboard(context);
  const canUseProvider = canUseProviderDashboard(context);
  const hasApplication = hasProviderApplication(context);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1>My account</h1>
        <p className="mt-2 text-muted">
          {role === "customer"
            ? "Keep your contact details up to date so a provider can reach you after you accept an offer."
            : "Keep your contact details and notification settings up to date."}
        </p>

        <section className="dash-profile-card mt-6">
          <span className="dash-avatar-lg" aria-hidden>
            {initials(context.profile.full_name, context.user.email)}
          </span>
          <div className="dash-profile-copy">
            <h2>{context.profile.full_name || "Your account"}</h2>
            <p>{context.user.email}</p>
          </div>
          <span className="dash-chip">
            {role === "admin"
              ? "Admin view"
              : role === "provider"
                ? "Provider view"
                : "Customer view"}
          </span>
        </section>

        {params.error === "suspended" ? (
          <div className="mt-6 flex gap-3 rounded-surface bg-danger-bg p-5 text-danger-fg">
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div>
              <p className="font-bold">Your account is suspended</p>
              <p className="mt-1 text-sm">
                You cannot post jobs or send offers while suspended. Contact the
                administrator if you think this is a mistake.
              </p>
            </div>
          </div>
        ) : null}

        {params.error === "forbidden" ? (
          <div className="mt-6 rounded-surface bg-warning-bg p-5 text-warning-fg">
            <p className="font-bold">That area is for admins</p>
            <p className="mt-1 text-sm">
              Your account does not have admin access.
            </p>
          </div>
        ) : null}

        {params.applied === "1" ? (
          <div className="mt-6 rounded-surface bg-success-bg p-5 text-success-fg">
            <p className="font-bold">Provider application submitted</p>
            <p className="mt-1 text-sm">
              You can keep using your customer dashboard while we review it.
              We aim to check completed applications within 24 hours.
            </p>
          </div>
        ) : null}

        {params.password === "updated" ? (
          <div className="mt-6 rounded-surface bg-success-bg p-5 text-success-fg">
            <p className="font-bold">Password updated</p>
            <p className="mt-1 text-sm">
              Your new password is saved. You can keep using your account.
            </p>
          </div>
        ) : null}

        {params.error === "dashboard-switch" ? (
          <div className="mt-6 rounded-surface bg-warning-bg p-5 text-warning-fg">
            <p className="font-bold">That switch is not available</p>
            <p className="mt-1 text-sm">
              You can switch once your provider application is approved.
            </p>
          </div>
        ) : null}

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
            <h2>Your details</h2>
            <p className="mt-1 text-sm text-muted">
              Your name is shown to the other party after an offer is accepted.
            </p>
            <div className="mt-5">
              <AccountForm profile={context.profile} />
            </div>
          </section>

          <section className="rounded-surface border border-line bg-surface p-5 md:p-6">
            <h2>Password</h2>
            <p className="mt-1 text-sm text-muted">
              Choose a new password if you need to. You will stay signed in.
            </p>
            <div className="mt-5">
              <PasswordForm />
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-surface border border-line bg-surface p-5 md:p-6">
          <h2>Sign out</h2>
          <p className="mt-1 text-sm text-muted">
            Sign out on this device. You can log back in at any time.
          </p>
          <form action={signOut} className="mt-4">
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="rounded-surface border border-line bg-surface p-5">
          <h2>Your dashboards</h2>
          <p className="mt-1 text-sm text-muted">
            {role === "admin"
              ? "You have full access to the administration area."
              : role === "provider"
                ? "Manage your provider profile and offers from one place."
                : "Post jobs, review offers and manage your account here."}
          </p>

          {/* Which view this account is looking at, said plainly. An account
              that can use both dashboards was showing one set of links or
              the other, and the only way to tell which was to guess from
              the links. */}
          <p className="mt-4 rounded-control border border-line bg-slate-100 p-3 text-sm">
            <span className="font-bold text-foreground">You are viewing: </span>
            <span className="text-muted">
              {role === "admin"
                ? "the admin area"
                : role === "provider"
                  ? "the provider dashboard"
                  : "the customer dashboard"}
            </span>
          </p>

          <div className="mt-4 flex flex-col gap-3 text-sm">
            {canUseCustomer ? (
              <Link
                href="/jobs"
                className="font-bold text-primary underline underline-offset-4"
              >
                Customer dashboard
              </Link>
            ) : null}
            {canUseCustomer ? (
              <Link
                href="/post-job"
                className="font-bold text-primary underline underline-offset-4"
              >
                Post a job
              </Link>
            ) : null}
            <Link
              href="/account/notifications"
              className="font-bold text-primary underline underline-offset-4"
            >
              Notifications and email settings
            </Link>
            {canUseCustomer && canUseProvider ? (
              <Link
                href="/provide"
                className="font-bold text-primary underline underline-offset-4"
              >
                Provider dashboard
              </Link>
            ) : null}
            {canUseCustomer && !canUseProviderDashboard && hasApplication ? (
              <Link
                href="/provide"
                className="font-bold text-primary underline underline-offset-4"
              >
                Provider application
              </Link>
            ) : null}
            {canUseCustomer && !hasApplication ? (
              <Link
                href="/provide/apply"
                className="font-bold text-primary underline underline-offset-4"
              >
                Want to offer services? Apply as a provider
              </Link>
            ) : null}
            {hasApplication ? (
              <p className="-mt-1 text-xs text-muted">
                Provider application:{" "}
                {context.providerProfile?.status.replace("_", " ")}
              </p>
            ) : null}
            {canSwitch ? (
              <>
                <p className="-mt-1 text-xs text-muted">
                  Both dashboards are available to this account. The switch
                  changes which one you are looking at, and it stays that way
                  when you sign back in.
                </p>
                <form action={switchDashboard}>
                  <input type="hidden" name="dashboard" value={switchTarget} />
                  <Button type="submit" variant="secondary">
                    {switchTarget === "provider"
                      ? "Switch to the provider dashboard"
                      : "Switch to the customer dashboard"}
                  </Button>
                </form>
              </>
            ) : null}
            {role === "admin" ? (
              <Link
                href="/admin"
                className="font-bold text-primary underline underline-offset-4"
              >
                Admin area
              </Link>
            ) : null}
          </div>
        </div>

        <div className="rounded-surface border border-line bg-surface p-5 text-sm">
          <p className="font-bold">Privacy</p>
          <p className="mt-1 text-muted">
            We show your postcode district to matching providers. Your full
            postcode, email and phone are released only after you accept an
            offer.
          </p>
          <Link
            href="/privacy"
            className="mt-3 inline-block font-bold text-primary underline underline-offset-4"
          >
            Read the privacy notice
          </Link>
        </div>
      </aside>
    </div>
  );
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="dash-page">
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]" aria-hidden>
            <div className="h-96 rounded-surface bg-slate-100" />
            <div className="h-64 rounded-surface bg-slate-100" />
          </div>
        }
      >
        <AccountContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
