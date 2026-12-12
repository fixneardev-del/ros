import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/permissions";
import { getEmailTemplateSettings, type EmailTemplateSettingRow } from "@/lib/emails/settings";
import { getSenderIdentities } from "@/lib/emails/senders";

export type EmailCampaignRow = {
  id: string;
  subject: string;
  heading: string;
  body: string;
  sender_email: string;
  sender_name: string;
  audience: string;
  status: string;
  recipient_count: number;
  delivered_count: number;
  failed_count: number;
  created_at: string;
  sent_at: string | null;
};

export type RecentEmailDeliveryRow = {
  id: string;
  to_email: string;
  template: string;
  status: string;
  delivery_status: string | null;
  provider_message_id: string | null;
  error: string | null;
  created_at: string;
  sent_at: string | null;
};

export async function getEmailAdminData(): Promise<{
  settings: EmailTemplateSettingRow[];
  campaigns: EmailCampaignRow[];
  recentDeliveries: RecentEmailDeliveryRow[];
  senders: ReturnType<typeof getSenderIdentities>;
}> {
  await requireAdmin();
  const supabase = await createServerSupabase();

  const [settings, campaignsRes, deliveriesRes] = await Promise.all([
    getEmailTemplateSettings(),
    supabase
      .from("email_campaigns")
      .select("id, subject, heading, body, sender_email, sender_name, audience, status, recipient_count, delivered_count, failed_count, created_at, sent_at")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("notification_deliveries")
      .select("id, to_email, template, status, delivery_status, provider_message_id, error, created_at, sent_at")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  return {
    settings,
    campaigns: (campaignsRes.data ?? []) as EmailCampaignRow[],
    recentDeliveries: (deliveriesRes.data ?? []) as RecentEmailDeliveryRow[],
    senders: getSenderIdentities(),
  };
}

export async function getMarketingAudience(options: {
  audience: "marketing_opt_in" | "all_customers" | "all_users";
}) {
  await requireAdmin();
  const admin = createAdminSupabase();
  if (!admin) return { ok: false as const, error: "Admin client is not configured.", recipients: [] };

  const { data: profiles, error: profilesError } = await admin
    .from("profiles")
    .select("id, role, full_name, is_suspended");

  if (profilesError) {
    return { ok: false as const, error: profilesError.message, recipients: [] };
  }

  let allowedIds = new Set<string>();
  for (const profile of profiles ?? []) {
    if (profile.is_suspended) continue;
    if (options.audience === "all_users") {
      allowedIds.add(profile.id);
    } else if (options.audience === "all_customers") {
      if (profile.role !== "admin") allowedIds.add(profile.id);
    } else {
      // marketing_opt_in filtered below
      if (profile.role !== "admin") allowedIds.add(profile.id);
    }
  }

  if (options.audience === "marketing_opt_in") {
    const { data: prefs } = await admin
      .from("notification_preferences")
      .select("user_id, marketing_opt_in")
      .eq("marketing_opt_in", true);
    const optedIn = new Set((prefs ?? []).map((row) => row.user_id));
    allowedIds = new Set([...allowedIds].filter((id) => optedIn.has(id)));
  }

  // Resolve emails via auth admin API (paginated).
  const emailById = new Map<string, string>();
  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) return { ok: false as const, error: error.message, recipients: [] };
    for (const user of data.users) {
      if (user.email && allowedIds.has(user.id)) {
        emailById.set(user.id, user.email);
      }
    }
    if (data.users.length < perPage) break;
    page += 1;
    if (page > 20) break; // safety bound
  }

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const recipients = [...emailById.entries()].map(([userId, email]) => ({
    userId,
    email,
    name: (profileById.get(userId)?.full_name as string | undefined) ?? "",
  }));

  return { ok: true as const, recipients };
}
