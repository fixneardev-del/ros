import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { isPlaceholderDomain } from "@/lib/emails/config";
import { failedWith, loaded, type LoadResult } from "@/lib/data/load-state";
import { unstable_cache } from "next/cache";

/**
 * Every public setting, as a map of key to value.
 *
 * A read that failed is not the same as a database with no settings in it.
 * The first would leave the settings page showing every default, and saving
 * that form would overwrite the copy the admin had written. So the failure is
 * reported and the page refuses to show the form.
 */
export async function getSiteSettings(): Promise<
  LoadResult<Record<string, string>>
> {
  if (!isSupabaseConfigured()) return loaded({});

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value");

  if (error) {
    return failedWith(
      "site settings",
      error,
      "The settings could not be loaded.",
      {},
    );
  }

  return loaded(
    Object.fromEntries(
      ((data ?? []) as { key: string; value: string }[]).map((row) => [
        row.key,
        row.value,
      ]),
    ),
  );
}

/**
 * One public setting, with a fallback.
 *
 * The fallback is a deliberate default rather than a false answer, so a
 * failed read falls back to it. The failure is written to the server log,
 * because a page that quietly shows the default copy instead of the copy the
 * admin wrote is worth knowing about.
 */
export async function getSiteSetting(key: string, fallback = "") {
  if (!isSupabaseConfigured()) return fallback;

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error) {
    console.error(
      `[settings] "${key}" failed to load:`,
      error.message,
    );
  }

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
  //
  // The environment fallback gets the same treatment. It used to be used
  // as it stood, so `SUPPORT_EMAIL=hello@example.com` in the platform
  // settings would have put the placeholder straight back on the footer.
  const usable = configured && !isPlaceholderDomain(configured) ? configured : "";

  const fromEnv = [env.supportEmail, env.adminEmail].find(
    (address) => address && !isPlaceholderDomain(address),
  );

  return usable || fromEnv || "";
}

/**
 * Where admin notifications go. A contact message, a report or a new
 * provider application all land here.
 *
 * A placeholder inbox is not monitored, so a notification sent to one is
 * lost. Rather than quietly lose it, the address is refused and the problem
 * is written to the server log, where it can be fixed.
 */
export async function getAdminNotificationEmail(): Promise<string> {
  const env = getServerEnv();
  const support = await getSupportEmail();
  if (support) return support;

  const fallback = env.adminEmail ?? "";
  if (fallback && isPlaceholderDomain(fallback)) {
    console.warn(
      "[settings] ADMIN_NOTIFICATION_EMAIL uses a placeholder domain; admin notifications have nowhere to go. Set a real address in Vercel.",
    );
    return "";
  }

  return fallback;
}
