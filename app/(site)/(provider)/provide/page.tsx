import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Clock3, MessageSquare, Star } from "lucide-react";
import { requireProvider } from "@/lib/permissions";
import { getCategories } from "@/lib/data/categories";
import { getDistricts } from "@/lib/data/locations";
import { getProviderById } from "@/lib/data/providers";
import {
  getReviewsByReviewer,
  getReviewsForUser,
  getReviewSummaryForUser,
} from "@/lib/data/reviews";
import { providerPhotoUrl } from "@/lib/storage";
import { getSiteSetting } from "@/lib/data/settings";
import { getProviderOffers, getProviderServices } from "@/lib/data/jobs";
import { StatusBadge } from "@/components/mend/status-badge";
import { ReviewList, ReviewScore } from "@/components/mend/review-list";
import { ProviderStagePanel } from "@/components/dash/provider-stage";
import { DashAlert } from "@/components/dash/dash-alert";
import { ActionForm } from "@/components/forms/action-form";
import {
  AddProviderPhotoForm,
  ProviderProfileForm,
} from "@/components/forms/provider-forms";
import { deleteProviderPhoto } from "@/lib/actions/provider";
import { ButtonLink } from "@/components/ui/button";
import { DataState, ErrorState } from "@/components/dash/data-state";
import { APPROVAL_MEANING } from "@/lib/provider-approval";

export const metadata: Metadata = { title: "Provider dashboard" };

type SearchParams = Promise<{ applied?: string; error?: string }>;

const card = "rounded-surface border border-line bg-surface p-5";

function statusCopy(status: string, reviewTurnaround: string) {
  if (status === "approved") {
    return "Your profile is live. Browse matching jobs and send offers when the work fits.";
  }
  if (status === "pending") {
    return `Your application is with the admin. We usually reply within ${reviewTurnaround}.`;
  }
  if (status === "rejected") {
    return "Your application was not approved. Read the note below and contact the administrator if you think this is a mistake.";
  }
  return "Your provider profile is suspended. You cannot send new offers while it is suspended.";
}

async function ProvideContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const context = await requireProvider();

  const providerResult = await getProviderById(context.user.id);

  if (providerResult.error) {
    return (
      <ErrorState
        title="Your provider profile could not be loaded"
        description="This page could not read your provider profile. Nothing has been counted as missing — try again in a moment."
        retryHref="/provide"
      />
    );
  }

  const provider = providerResult.data;

  if (!provider) {
    // The account exists but has never applied to offer services. This is a
    // stage of its own, not an error.
    return (
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="dash-kicker">Provider dashboard</p>
            <h1 className="mt-2">Offer your services on ROS</h1>
          </div>
        </div>
        <div className="mt-6">
          <ProviderStagePanel stage="not_applied" />
        </div>
        <div className="mt-6 rounded-surface border border-line bg-surface p-5">
          <p className="font-bold">Why we ask you to apply</p>
          <p className="mt-1 text-sm text-muted">
            A customer is trusting you with their home, so every application is
            reviewed before a provider can send an offer. It also keeps the
            marketplace honest for the people who are already approved.
          </p>
          <p className="mt-3 text-sm text-muted">{APPROVAL_MEANING}</p>
        </div>
      </div>
    );
  }

  const [categories, districts, currentCategoryResult, offersResult, reviewsResult, summaryResult, myReviewsResult] =
    await Promise.all([
      getCategories(),
      getDistricts(),
      getProviderServices(context.user.id),
      getProviderOffers(context.user.id),
      getReviewsForUser(context.user.id),
      getReviewSummaryForUser(context.user.id),
      getReviewsByReviewer(context.user.id),
    ]);

  const currentCategoryIds = currentCategoryResult.data;
  const offers = offersResult.data;
  const reviews = reviewsResult.data;
  const reviewSummary = summaryResult.data;

  // The turnaround is public copy the admin controls, and it is the same
  // number the review queue uses to flag overdue applications.
  const reviewTurnaround =
    (await getSiteSetting(
      "review_turnaround",
      "2 working days",
    )) || "2 working days";

  const photos = [...provider.provider_photos].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const submitted = offers.filter((o) => o.status === "submitted").length;
  const accepted = offers.filter((o) => o.status === "accepted").length;
  const completed = offers.filter((o) => o.job_requests?.completed_at).length;

  // A provider can review the customer once the job they were accepted for is
  // marked complete. The prompt only shows for jobs that have no review from
  // this provider yet — so it has to be the reviews this provider has
  // written that are checked, not the reviews this provider has received.
  const reviewedJobIds = new Set(
    myReviewsResult.data.map((review) => review.job_id),
  );
  const reviewableJobs = offers.filter(
    (offer) =>
      offer.status === "accepted" &&
      offer.job_requests?.completed_at &&
      !reviewedJobIds.has(offer.job_requests?.id),
  );

  const stats = [
    {
      label: "Offers sent",
      value: offers.length,
      Icon: MessageSquare,
      tone: "blue" as const,
      href: "/provide/offers",
      meta: offers.length === 1 ? "Offer sent so far" : "Offers sent so far",
    },
    {
      label: "Waiting for reply",
      value: submitted,
      Icon: Clock3,
      tone: "orange" as const,
      href: "/provide/offers",
      meta: "Submitted offers",
    },
    {
      label: "Accepted",
      value: accepted,
      Icon: CheckCircle2,
      tone: "green" as const,
      href: "/provide/offers",
      meta: accepted === 1 ? "Accepted offer" : "Accepted offers",
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="dash-kicker">Provider dashboard</p>
          <h1 className="mt-2">{provider.display_name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge kind="provider" status={provider.status} />
            <span className="text-sm text-muted">
              {provider.provider_type.replace("_", " ")}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {provider.status === "approved" ? (
            <>
              <ButtonLink href="/provide/jobs">Find work</ButtonLink>
              <ButtonLink href="/provide/offers" variant="secondary">
                My offers
              </ButtonLink>
            </>
          ) : null}
          <ButtonLink
            href={`/providers/${provider.user_id}`}
            variant="secondary"
          >
            View public profile
          </ButtonLink>
        </div>
      </div>

      {params.applied ? (
        <div className="mt-6">
          <DashAlert tone="success">
            Application sent. We will email you when the admin has reviewed it.
          </DashAlert>
        </div>
      ) : null}

      {params.error === "not-approved" ? (
        <div className="mt-6">
          <DashAlert tone="warning">
            You need an approved provider profile to browse matching jobs or send
            offers.
          </DashAlert>
        </div>
      ) : null}

      {provider.status !== "approved" ? (
        <div className="mt-6">
          <ProviderStagePanel
            stage={provider.status}
            needsMoreInfoNote={provider.needs_more_info_note}
            rejectionReason={provider.rejection_reason}
            reviewTurnaround={reviewTurnaround}
          />
        </div>
      ) : null}

      {provider.status === "approved" ? (
        <>
      <DataState
        error={offersResult.error}
        title="Your offers could not be loaded"
        description="The counts below are missing because the offers could not be read. Nothing here has been counted as zero."
        retryHref="/provide"
      >
        <div className="dash-kpi-grid dash-kpi-grid-3 mt-6">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className={`dash-kpi dash-kpi-${stat.tone}`}
              style={{ textDecoration: "none" }}
            >
              <div className="dash-kpi-top">
                <span className="dash-kpi-label">{stat.label}</span>
                <span className="dash-kpi-icon">
                  <stat.Icon aria-hidden />
                </span>
              </div>
              <p className="dash-kpi-value">{stat.value}</p>
              <span className="dash-kpi-meta">{stat.meta}</span>
            </Link>
          ))}
        </div>
      </DataState>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className={`${card}`}>
          <p className="font-bold">Next step</p>
          <p className="mt-2 text-sm text-muted">
            {statusCopy(provider.status, reviewTurnaround)}
          </p>
          {provider.needs_more_info_note ? (
            <p className="mt-3 rounded-control bg-warning-bg p-3 text-sm text-warning-fg">
              Admin note: {provider.needs_more_info_note}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/provide/jobs" className="inline-flex items-center gap-2 text-sm font-bold text-primary underline underline-offset-4">
              Find matching jobs <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/provide/offers" className="inline-flex items-center gap-2 text-sm font-bold text-primary underline underline-offset-4">
              Track my offers <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          {reviewableJobs.length > 0 &&
          !offersResult.error &&
          !myReviewsResult.error ? (
            <div className="mt-5 border-t border-line pt-4">
              <p className="font-bold">Leave a review</p>
              <p className="mt-1 text-sm text-muted">
                These jobs are complete. Rate the customer so other providers know
                what to expect.
              </p>
              <div className="mt-3 space-y-2">
                {reviewableJobs.slice(0, 3).map((offer) => (
                  <Link
                    key={offer.id}
                    href={`/jobs/${offer.job_requests?.id}`}
                    className="flex items-center justify-between gap-3 rounded-control border border-line px-4 py-3 text-sm hover:bg-info-bg"
                    style={{ textDecoration: "none" }}
                  >
                    <span className="min-w-0 truncate font-bold text-foreground">
                      {offer.job_requests?.title}
                    </span>
                    <Star className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link>
                ))}
              </div>
              {reviewableJobs.length > 3 ? (
                <p className="mt-3 text-sm text-muted">
                  {reviewableJobs.length - 3} more completed job
                  {reviewableJobs.length - 3 === 1 ? "" : "s"} are waiting for a
                  review from you.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={`${card}`}>
          <p className="font-bold">At a glance</p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <span className="text-muted">Profile status</span>
              <StatusBadge kind="provider" status={provider.status} />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <span className="text-muted">Services</span>
              <span className="font-bold">{provider.provider_services.length}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <span className="text-muted">Areas covered</span>
              <span className="font-bold">{provider.service_districts.length}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted">Completed jobs</span>
              <span className="font-bold">
                {offersResult.error ? "—" : completed}
              </span>
            </div>
          </div>
        </div>
      </div>
        </>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <section className={card} id="profile">
            <h2>Profile</h2>
            <p className="mt-1 text-sm text-muted">
              Keep your services, areas and photos accurate. Changing your name
              or provider type may send your profile back for review.
            </p>
            <div className="mt-5">
              {/*
                The form starts from the services the provider already has.
                If that read failed, the form would start with nothing ticked,
                and saving it would remove the services they had. The form is
                withheld until the services can be read.
              */}
              {currentCategoryResult.error ? (
                <ErrorState
                  title="Your services could not be loaded"
                  description="Your saved services could not be read, so the form is not shown. Saving it now could remove the services you already have."
                  retryHref="/provide"
                />
              ) : (
                <ProviderProfileForm
                  provider={provider}
                  categories={categories}
                  districts={districts}
                  currentCategoryIds={currentCategoryIds}
                />
              )}
            </div>
          </section>

          <section className={`${card} mt-6`}>
            <h2>Photos</h2>
            <p className="mt-1 text-sm text-muted">
              Add 1 to 6 photos. The first photo is used on your public profile.
            </p>

            {photos.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {photos.map((photo) => {
                  const url = providerPhotoUrl(photo.storage_path);
                  return (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-photo border border-line"
                    >
                      {url ? (
                        <Image
                          src={url}
                          alt={photo.alt_text || `Work by ${provider.display_name}`}
                          width={400}
                          height={300}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-sm text-muted">
                          Photo unavailable
                        </div>
                      )}
                      <figcaption className="border-t border-line bg-surface p-2">
                        <ActionForm
                          action={deleteProviderPhoto}
                          fields={{ photoId: photo.id }}
                          label="Remove"
                          variant="quiet"
                          confirmMessage="Remove this photo from your profile?"
                          successMessage="Photo removed."
                          className="text-sm"
                        />
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">No photos yet.</p>
            )}

            {photos.length < 6 ? (
              <div className="mt-5 max-w-md">
                <AddProviderPhotoForm />
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">
                You have the maximum of 6 photos.
              </p>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <div className={card}>
            <h2>Your services</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {provider.provider_services.map((service) =>
                service.service_categories ? (
                  <span
                    key={service.category_id}
                    className="rounded-full border border-line-strong bg-surface px-3 py-1 text-sm font-bold"
                  >
                    {service.service_categories.name}
                  </span>
                ) : null,
              )}
            </div>
            {provider.provider_services.length === 0 ? (
              <p className="mt-2 text-sm text-muted">No services selected yet.</p>
            ) : null}
          </div>

          <div className={card}>
            <h2>Your pilot areas</h2>
            <p className="mt-2 text-sm text-muted">
              {provider.service_districts.join(", ") || "No areas selected."}
            </p>
          </div>

          <div className={card}>
            <h2>Your reviews</h2>
            <DataState
              error={reviewsResult.error ?? summaryResult.error}
              title="Your reviews could not be loaded"
              description="The reviews on this profile could not be read, so this panel is empty for a reason other than there being no reviews."
              retryHref="/provide"
            >
              <div className="mt-3">
                <ReviewScore
                  summary={reviewSummary}
                  subject="provider"
                  emptyText="No one has reviewed you yet. A customer and the provider they hired can each leave a review after a job is completed."
                />
              </div>
              <div className="mt-4">
                <ReviewList
                  reviews={reviews}
                  totalCount={reviewSummary.count}
                  emptyText="You have not received any written reviews yet. A review appears here after a job is completed and the customer leaves one."
                />
              </div>
            </DataState>
          </div>

          <div className={`${card} text-sm`}>
            <p className="font-bold">Need help?</p>
            <p className="mt-1 text-muted">
              Read the provider guidance in the{" "}
              <Link
                href="/terms"
                className="font-bold text-primary underline underline-offset-4"
              >
                terms
              </Link>
              . For account problems, contact the administrator.
            </p>
          </div>

          <div className={`${card} text-sm`}>
            <p className="font-bold">Make a complaint</p>
            <p className="mt-1 text-muted">
              If something went wrong with a job or a customer, you can report it from the job page or contact the ROS team.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href="/contact" className="font-bold text-primary underline underline-offset-4">
                Contact support / make a complaint
              </Link>
              <Link href="/provide/offers" className="font-bold text-primary underline underline-offset-4">
                View my offers
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ProvidePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="dash-page">
      <Suspense
        fallback={
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]" aria-hidden>
            <div className="h-96 rounded-surface bg-slate-100" />
            <div className="h-64 rounded-surface bg-slate-100" />
          </div>
        }
      >
        <ProvideContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
