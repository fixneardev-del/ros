import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { isPlaceholderDomain } from "@/lib/emails/config";
import { unstable_cache } from "next/cache";

export async function getSiteSettings() {
  if (!isSupabaseConfigured()) return {};

  const supabase = await createServerSupabase();
  const { data } = await supabase.from("site_settings").select("key, value");

  return Object.fromEntries(
    ((data ?? []) as { key: string; value: string }[]).map((row) => [row.key, row.value]),
  );
}

export async function getSiteSetting(key: string, fallback = "") {
  if (!isSupabaseConfigured()) return fallback;

  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  return (data as { value: string } | null)?.value ?? fallback;
}

/**
 * The mailbox customers are told to write to.
 *
 * This is read through the service client rather than the request client,
 * and it is cached. The public landing page needs the address, and reading it
 * through the request client would force that page to be rendered on every
 * request instead of being served as a static page.
 */
const readSupportEmail = unstable_cache(
  async () => {
    const admin = createAdminSupabase();
    if (!admin) return "";

    const { data } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "support_email")
      .maybeSingle();

    return (data as { value: string } | null)?.value ?? "";
  },
  ["support-email"],
  { tags: ["support-email"], revalidate: 300 },
);

export async function getSupportEmail(): Promise<string> {
  const env = getServerEnv();
  const configured = await readSupportEmail();

  // A placeholder address is not a monitored inbox. Never show one on the
  // public site or use one as a reply-to; fall back to the real configured
  // address instead.
  const usable = configured && !isPlaceholderDomain(configured) ? configured : "";
  return usable || env.supportEmail || env.adminEmail || "";
}

/**
 * Where admin notifications go. A contact message, a report or a new
 * provider application all land here.
 */
export async function getAdminNotificationEmail(): Promise<string> {
  const env = getServerEnv();
  return (await getSupportEmail()) || env.adminEmail || "";
}
