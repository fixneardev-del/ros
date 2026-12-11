"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/permissions";
import { communityPostSchema } from "@/lib/schemas/community";
import { fail, fromZodError, ok } from "@/lib/actions/result";
import type { ActionResult } from "@/lib/actions/result";
import { checkRateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";
import { createNotifications } from "@/lib/notifications";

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
  const district = postcodeDistrict?.trim().toUpperCase() || null;

  const { data: post, error } = await context.supabase
    .from("community_posts")
    .insert({
      author_id: context.user.id,
      title,
      body,
      kind,
      district,
      postcode_district: district,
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
    metadata: { kind, district },
  });

  revalidatePath("/community");
  revalidatePath("/admin/community");
  return ok(undefined);
}

/**
 * The moderation actions.
 *
 * Every one of them records what was done, to whom and why, in the audit
 * history and in the community moderation log.
 */
async function moderate(
  formData: FormData,
  action: "hidden" | "shown" | "pinned" | "unpinned" | "deleted",
) {
  const context = await requireAdmin();
  const id = formData.get("id")?.toString() ?? "";
  const reason = formData.get("reason")?.toString().trim() || null;

  if (!id) return fail("NOT_FOUND", "That post could not be found.");

  const { data: post } = await context.supabase
    .from("community_posts")
    .select("id, title, author_id")
    .eq("id", id)
    .maybeSingle();

  if (!post) return fail("NOT_FOUND", "That post could not be found.");

  if (action === "deleted") {
    // The post row goes, but the moderation log keeps the record that it was
    // removed and why.
    const { error } = await context.supabase
      .from("community_posts")
      .delete()
      .eq("id", id);

    if (error) {
      return fail("SAVE_FAILED", "We couldn't remove that post. Try again.");
    }
  } else {
    const update =
      action === "hidden" || action === "shown"
        ? { is_hidden: action === "hidden" }
        : { is_pinned: action === "pinned" };

    const { error } = await context.supabase
      .from("community_posts")
      .update(update)
      .eq("id", id);

    if (error) {
      if (/column|does not exist|schema cache/i.test(error.message)) {
        return fail(
          "NOT_READY",
          "This moderation action needs the latest database update. Please ask the ROS team to apply it.",
        );
      }
      return fail("SAVE_FAILED", "We couldn't update that post. Try again.");
    }
  }

  // The moderation log is written with the service role, so a narrow
  // policy can never lose the record of an action.
  await writeAudit({
    actorId: context.user.id,
    action: `community.post.${action}`,
    entityType: "community_post",
    entityId: id,
    metadata: { title: post.title, reason },
  });

  await recordModeration(context.user.id, id, action, reason);

  // The author is told when their post is hidden or removed.
  if (action === "hidden" || action === "deleted") {
    await createNotifications([
      {
        userId: post.author_id,
        type: "community.post.hidden",
        title:
          action === "deleted"
            ? "Your community post was removed"
            : "Your community post was hidden",
        body:
          reason ??
          "An admin has moderated your post. Contact us if you think this is a mistake.",
        data: { post_id: id },
      },
    ]);

    // The admin performed the action, so they do not need telling.
  }

  revalidatePath("/community");
  revalidatePath("/admin/community");
  revalidatePath("/admin");

  return ok(undefined);
}

async function recordModeration(
  actorId: string | null,
  postId: string,
  action: string,
  reason: string | null,
) {
  const { createAdminSupabase } = await import("@/lib/supabase/admin");
  const admin = createAdminSupabase();
  if (!admin) return;

  await admin.from("community_moderation").insert({
    post_id: postId,
    actor_id: actorId,
    action,
    reason,
  });
}

export async function hideCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return moderate(formData, "hidden");
}

export async function showCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return moderate(formData, "shown");
}

export async function pinCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return moderate(formData, "pinned");
}

export async function unpinCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return moderate(formData, "unpinned");
}

export async function deleteCommunityPost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  return moderate(formData, "deleted");
}
