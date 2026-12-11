"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/permissions";
import { communityPostSchema } from "@/lib/schemas/community";
import { fail, fromZodError, ok } from "@/lib/actions/result";
import type { ActionResult } from "@/lib/actions/result";
import { checkRateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";

export async function createCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const context = await requireUser("/community");
  const parsed = communityPostSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    kind: formData.get("kind"),
    postcodeDistrict: formData.get("postcodeDistrict"),
  });
  if (!parsed.success) return fromZodError(parsed.error);

  const limit = checkRateLimit(
    `community:${context.user.id}`,
    5,
    60 * 60 * 1000,
  );
  if (!limit.allowed) {
    return fail(
      "RATE_LIMITED",
      "You have posted a lot recently. Wait a little before posting again.",
    );
  }

  const { title, body, kind, postcodeDistrict } = parsed.data;

  const { data: post, error } = await context.supabase
    .from("community_posts")
    .insert({
      author_id: context.user.id,
      title,
      body,
      kind,
      postcode_district: postcodeDistrict?.trim().toUpperCase() || null,
    })
    .select("id")
    .single();

  if (error || !post) {
    if (error && /does not exist|not found|schema cache/i.test(error.message)) {
      return fail(
        "NOT_READY",
        "The community is not switched on yet. Please contact the ROS team.",
      );
    }
    return fail("SAVE_FAILED", "We couldn't post that. Please try again.");
  }

  await writeAudit({
    actorId: context.user.id,
    action: "community.post.created",
    entityType: "community_post",
    entityId: post.id,
    metadata: { kind },
  });

  revalidatePath("/community");
  return ok(undefined);
}

/**
 * Moderation. An admin can hide a post that breaks the guidelines and show
 * it again if the decision was wrong.
 */
export async function setCommunityPostHidden(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const context = await requireAdmin();
  const id = formData.get("id")?.toString() ?? "";
  const hidden = formData.get("hidden")?.toString() === "true";

  if (!id) return fail("NOT_FOUND", "That post could not be found.");

  const { error } = await context.supabase
    .from("community_posts")
    .update({ is_hidden: hidden })
    .eq("id", id);

  if (error) {
    return fail("SAVE_FAILED", "We couldn't update that post. Try again.");
  }

  await writeAudit({
    actorId: context.user.id,
    action: hidden ? "community.post.hidden" : "community.post.shown",
    entityType: "community_post",
    entityId: id,
  });

  revalidatePath("/community");
  revalidatePath("/admin/community");
  return ok(undefined);
}
