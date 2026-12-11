"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/permissions";
import { reviewSchema } from "@/lib/schemas/review";
import { fail, fromZodError, ok } from "@/lib/actions/result";
import type { ActionResult } from "@/lib/actions/result";
import { writeAudit } from "@/lib/audit";

export async function submitReview(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const context = await requireUser();
  const parsed = reviewSchema.safeParse({
    jobId: formData.get("jobId"),
    rating: formData.get("rating"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const { jobId, rating, comment } = parsed.data;

  const { data: job } = await context.supabase
    .from("job_requests")
    .select("id, customer_id, status, completed_at, accepted_offer_id, title")
    .eq("id", jobId)
    .maybeSingle();

  if (!job) return fail("NOT_FOUND", "That job could not be found.");
  if (job.status !== "closed" || !job.completed_at || !job.accepted_offer_id) {
    return fail("NOT_READY", "You can only leave a review after the job is completed.");
  }

  const { data: offer } = await context.supabase
    .from("provider_offers")
    .select("id, provider_id, status")
    .eq("id", job.accepted_offer_id)
    .maybeSingle();

  if (!offer || offer.status !== "accepted") {
    return fail("NOT_FOUND", "The accepted offer for this job could not be found.");
  }

  const isCustomer = job.customer_id === context.user.id;
  const isProvider = offer.provider_id === context.user.id;
  if (!isCustomer && !isProvider) {
    return fail("FORBIDDEN", "You can only review jobs you were part of.");
  }

  const revieweeId = isCustomer ? offer.provider_id : job.customer_id;
  const reviewerRole = isCustomer ? "customer" : "provider";

  const { error } = await context.supabase.from("reviews").insert({
    job_id: jobId,
    reviewer_id: context.user.id,
    reviewee_id: revieweeId,
    reviewer_role: reviewerRole,
    rating,
    comment,
  });

  if (error) {
    if (/duplicate|unique/i.test(error.message)) {
      return fail("DUPLICATE", "You have already left a review for this job.");
    }
    if (/does not exist|not found|schema cache/i.test(error.message)) {
      return fail(
        "NOT_READY",
        "Reviews are not switched on yet. Please contact the ROS team.",
      );
    }
    return fail("SAVE_FAILED", "We couldn't save your review. Please try again.");
  }

  await writeAudit({
    actorId: context.user.id,
    action: "review.created",
    entityType: "review",
    entityId: jobId,
    metadata: { job_id: jobId, reviewee_id: revieweeId, reviewer_role: reviewerRole, rating },
  });

  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/jobs");
  revalidatePath("/provide");
  revalidatePath(`/providers/${revieweeId}`);
  return ok(undefined);
}
