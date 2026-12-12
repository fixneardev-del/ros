"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/permissions";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAllowedSenderEmail, resolveSender } from "@/lib/emails/senders";
import { isManagedTemplateKey } from "@/lib/emails/settings";
import { getMarketingAudience } from "@/lib/data/email-admin";
import { sendEmail } from "@/lib/emails/send";
import { layout, escapeHtml } from "@/lib/emails/templates";

function back(path: string, params: Record<string, string>): never {
  const search = new URLSearchParams(params).toString();
  redirect(`${path}?${search}`);
}

function ok(path: string, message: string): never {
  return back(path, { ok: message });
}

function err(path: string, message: string): never {
  return back(path, { error: message });
}

const templateSchema = z.object({
  key: z.enum([
    "auth.welcome",
    "auth.onboarding",
    "auth.signed_in",
    "auth.password_reset",
    "marketing.newsletter",
  ]),
  enabled: z.enum(["on", "off"]).default("on"),
  senderEmail: z.string().trim().email("Choose a sender address."),
  subject: z.string().trim().max(200).default(""),
  heading: z.string().trim().max(200).default(""),
  body: z.string().trim().max(5000).default(""),
  ctaLabel: z.string().trim().max(80).default(""),
  ctaUrl: z.string().trim().max(500).default(""),
});

export async function saveEmailTemplateSettingAction(formData: FormData) {
  const context = await requireAdmin();
  const parsed = templateSchema.safeParse({
    key: formData.get("key"),
    enabled: formData.get("enabled") === "on" ? "on" : "off",
    senderEmail: formData.get("senderEmail"),
    subject: formData.get("subject") ?? "",
    heading: formData.get("heading") ?? "",
    body: formData.get("body") ?? "",
    ctaLabel: formData.get("ctaLabel") ?? "",
    ctaUrl: formData.get("ctaUrl") ?? "",
  });

  const path = "/admin/email";
  if (!parsed.success) {
    return err(path, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const value = parsed.data;
  if (!isManagedTemplateKey(value.key)) return err(path, "Unknown email template.");
  if (!isAllowedSenderEmail(value.senderEmail)) {
    return err(path, "Choose one of the approved sender addresses.");
  }
  if (value.ctaUrl && !/^https?:\/\//.test(value.ctaUrl) && !value.ctaUrl.startsWith("/")) {
    return err(path, "CTA link must be a full URL or a site path.");
  }

  const { error } = await context.supabase
    .from("email_template_settings")
    .upsert(
      {
        key: value.key,
        enabled: value.enabled === "on",
        sender_email: value.senderEmail.toLowerCase(),
        subject: value.subject,
        heading: value.heading,
        body: value.body,
        cta_label: value.ctaLabel,
        cta_url: value.ctaUrl,
        updated_by: context.user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

  if (error) return err(path, error.message);

  revalidatePath("/admin/email");
  return ok(path, "Email template saved.");
}

const campaignSchema = z.object({
  senderEmail: z.string().trim().email("Choose a sender address."),
  subject: z.string().trim().min(3, "Enter a subject.").max(200),
  heading: z.string().trim().min(3, "Enter a heading.").max(200),
  body: z.string().trim().min(10, "Enter the message body.").max(5000),
  ctaLabel: z.string().trim().max(80).default(""),
  ctaUrl: z.string().trim().max(500).default(""),
  audience: z.enum(["marketing_opt_in", "all_customers", "all_users"]),
});

function toParagraphs(value: string) {
  return value
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">${escapeHtml(part)}</p>`)
    .join("");
}

function textBody(heading: string, body: string, ctaLabel?: string, ctaUrl?: string) {
  return [
    "Repairs and Other Services",
    "",
    heading,
    "",
    body,
    ctaLabel && ctaUrl ? `\n${ctaLabel}: ${ctaUrl}` : "",
    "",
    "You received this email because you have a Repairs and Other Services account.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function sendMarketingEmailAction(formData: FormData) {
  const context = await requireAdmin();
  const path = "/admin/email";

  const parsed = campaignSchema.safeParse({
    senderEmail: formData.get("senderEmail"),
    subject: formData.get("subject"),
    heading: formData.get("heading"),
    body: formData.get("body"),
    ctaLabel: formData.get("ctaLabel") ?? "",
    ctaUrl: formData.get("ctaUrl") ?? "",
    audience: formData.get("audience"),
  });

  if (!parsed.success) {
    return err(path, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  }

  const value = parsed.data;
  if (!isAllowedSenderEmail(value.senderEmail)) {
    return err(path, "Choose one of the approved sender addresses.");
  }
  if (value.ctaUrl && !/^https?:\/\//.test(value.ctaUrl) && !value.ctaUrl.startsWith("/")) {
    return err(path, "CTA link must be a full URL or a site path.");
  }

  const audience = await getMarketingAudience({ audience: value.audience });
  if (!audience.ok) return err(path, audience.error);
  if (audience.recipients.length === 0) {
    return err(path, "No recipients matched that audience.");
  }

  const sender = resolveSender(value.senderEmail);
  const admin = createAdminSupabase();
  if (!admin) return err(path, "Email sending is not configured.");

  const { data: campaign, error: campaignError } = await admin
    .from("email_campaigns")
    .insert({
      created_by: context.user.id,
      sender_name: sender.name,
      sender_email: sender.email,
      subject: value.subject,
      heading: value.heading,
      body: value.body,
      cta_label: value.ctaLabel,
      cta_url: value.ctaUrl,
      audience: value.audience,
      status: "sending",
      recipient_count: audience.recipients.length,
    })
    .select("id")
    .single();

  if (campaignError || !campaign) {
    return err(path, campaignError?.message ?? "Could not create the campaign.");
  }

  let deliveredCount = 0;
  let failedCount = 0;

  for (const recipient of audience.recipients) {
    const personalisedBody = toParagraphs(value.body.replace(/\{\{\s*name\s*\}\}/g, recipient.name || "there"));
    const cta = value.ctaLabel && value.ctaUrl ? { label: value.ctaLabel, url: value.ctaUrl } : undefined;
    const html = layout(
      value.heading,
      `${recipient.name ? `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">Hi ${escapeHtml(recipient.name)},</p>` : ""}${personalisedBody}<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475666">You received this email because you have a Repairs and Other Services account.</p>`,
      cta,
      value.subject,
    );

    const { data: delivery, error: deliveryError } = await admin
      .from("notification_deliveries")
      .insert({
        user_id: recipient.userId,
        to_email: recipient.email,
        template: "marketing.campaign",
        payload: { campaignId: campaign.id, audience: value.audience },
        channel: "email",
        status: "queued",
      })
      .select("id")
      .single();

    if (deliveryError || !delivery) {
      failedCount += 1;
      continue;
    }

    const result = await sendEmail({
      template: "marketing.campaign",
      to: recipient.email,
      subject: value.subject,
      html,
      text: textBody(value.heading, value.body.replace(/\{\{\s*name\s*\}\}/g, recipient.name || "there"), value.ctaLabel, value.ctaUrl),
      event: "marketing.campaign",
      from: sender.from,
      idempotencyKey: `marketing/${campaign.id}/${recipient.userId}`,
    });

    if (result.ok && result.skipped) {
      await admin
        .from("notification_deliveries")
        .update({
          status: "failed",
          error: result.reason ?? "Email is not configured.",
          attempt_count: 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", delivery.id);
      failedCount += 1;
      continue;
    }

    await admin
      .from("notification_deliveries")
      .update({
        status: result.ok ? "sent" : "failed",
        error: result.ok ? null : result.error,
        attempt_count: 1,
        sent_at: result.ok ? new Date().toISOString() : null,
        provider_message_id: result.ok ? result.providerMessageId : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", delivery.id);

    if (result.ok) deliveredCount += 1;
    else failedCount += 1;
  }

  const finalStatus =
    failedCount === 0 ? "sent" : deliveredCount === 0 ? "failed" : "partially_sent";

  await admin
    .from("email_campaigns")
    .update({
      status: finalStatus,
      delivered_count: deliveredCount,
      failed_count: failedCount,
      sent_at: new Date().toISOString(),
    })
    .eq("id", campaign.id);

  revalidatePath("/admin/email");
  return ok(
    path,
    `Marketing email ${finalStatus.replace("_", " ")}. ${deliveredCount} sent, ${failedCount} failed.`,
  );
}
