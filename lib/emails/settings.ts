import { createAdminSupabase } from "@/lib/supabase/admin";
import type { EmailTemplateOverride, EmailTemplateOverrides } from "@/lib/emails/templates";
import { resolveSender } from "@/lib/emails/senders";

export type EmailTemplateSettingRow = {
  key: string;
  enabled: boolean;
  sender_email: string;
  subject: string;
  heading: string;
  body: string;
  cta_label: string;
  cta_url: string;
  updated_at: string;
};

const MANAGED_KEYS = [
  "auth.welcome",
  "auth.signed_in",
  "auth.password_reset",
  "auth.onboarding",
  "job.created.customer",
  "job.created.admin",
  "job.cancelled",
  "job.completed",
  "job.removed",
  "offer.created",
  "offer.accepted",
  "offer.declined",
  "marketing.newsletter",
] as const;
export type ManagedTemplateKey = (typeof MANAGED_KEYS)[number];

export function isManagedTemplateKey(value: string): value is ManagedTemplateKey {
  return (MANAGED_KEYS as readonly string[]).includes(value);
}

/**
 * The template rows an event can read.
 *
 * Most events render one message whose template name is the event name. A few
 * events render more than one message (a new job tells the customer and the
 * admin), so those rows are named and read separately. Keeping the mapping
 * here means `emit` and the retry endpoint load exactly the overrides they can
 * use instead of guessing from the event name.
 */
const EVENT_TEMPLATE_KEYS: Partial<Record<string, ManagedTemplateKey[]>> = {
  "job.created": ["job.created.customer", "job.created.admin"],
  "job.cancelled": ["job.cancelled"],
  "job.completed": ["job.completed"],
  "job.removed": ["job.removed"],
  "offer.created": ["offer.created"],
  "offer.accepted": ["offer.accepted"],
  "offer.declined": ["offer.declined"],
};

export function emailTemplateKeysForEvent(event: string): string[] {
  return [event, ...(EVENT_TEMPLATE_KEYS[event] ?? [])];
}

function toOverride(row: EmailTemplateSettingRow): EmailTemplateOverride {
  const sender = resolveSender(row.sender_email);
  return {
    enabled: row.enabled,
    senderEmail: sender.from,
    subject: row.subject,
    heading: row.heading,
    body: row.body,
    ctaLabel: row.cta_label,
    ctaUrl: row.cta_url,
  };
}

export async function getEmailTemplateOverrides(
  keys: string[],
): Promise<EmailTemplateOverrides> {
  const wanted = [...new Set(keys)].filter(isManagedTemplateKey);
  if (wanted.length === 0) return {};

  const admin = createAdminSupabase();
  if (!admin) return {};

  const { data, error } = await admin
    .from("email_template_settings")
    .select("key, enabled, sender_email, subject, heading, body, cta_label, cta_url, updated_at")
    .in("key", wanted);

  if (error || !data) {
    console.error("[email] could not load email template settings", error?.message);
    return {};
  }

  const overrides: EmailTemplateOverrides = {};
  for (const row of data as EmailTemplateSettingRow[]) {
    overrides[row.key] = toOverride(row);
  }
  return overrides;
}

export async function getEmailTemplateSettings(): Promise<EmailTemplateSettingRow[]> {
  const admin = createAdminSupabase();
  if (!admin) {
    return MANAGED_KEYS.map((key) => ({
      key,
      enabled: true,
      sender_email: "info@hireros.com",
      subject: "",
      heading: "",
      body: "",
      cta_label: "",
      cta_url: "",
      updated_at: new Date(0).toISOString(),
    }));
  }

  const { data } = await admin
    .from("email_template_settings")
    .select("key, enabled, sender_email, subject, heading, body, cta_label, cta_url, updated_at")
    .order("key", { ascending: true });

  const byKey = new Map(
    ((data ?? []) as EmailTemplateSettingRow[]).map((row) => [row.key, row]),
  );

  return MANAGED_KEYS.map((key) => byKey.get(key) ?? ({
    key,
    enabled: true,
    sender_email: "info@hireros.com",
    subject: "",
    heading: "",
    body: "",
    cta_label: "",
    cta_url: "",
    updated_at: new Date(0).toISOString(),
  }));
}
