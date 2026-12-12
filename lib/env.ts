import { getEmailSettings } from "@/lib/emails/config";

export function getPublicEnv() {
  // Supabase has renamed the public API key. The publishable key is the
  // current name; the anon key is still accepted so older projects and the
  // local stack keep working.
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";

  return {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    supabaseAnonKey: supabaseKey,
  };
}

export function getServerEnv() {
  // The secret key is the current name for the server-only key. The service
  // role key is still accepted.
  const secretKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  // The email values live in lib/emails/config so that the email layer has a
  // single place that reads the environment. They are still returned here for
  // the callers that only need a plain address.
  const email = getEmailSettings();

  return {
    serviceRoleKey: secretKey,
    resendApiKey: email.apiKey,
    emailFrom: email.from,
    emailReplyTo: email.replyTo,
    adminEmail: email.adminEmail,
    supportEmail: email.supportEmail,
  };
}

export function isSupabaseConfigured() {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return Boolean(supabaseUrl && supabaseAnonKey);
}

// The email configuration lives in lib/emails/config. It is imported here so
// that callers of getServerEnv keep working, but the checks themselves belong
// with the email layer.
export { getEmailConfig, isEmailConfigured } from "@/lib/emails/config";
export type { EmailConfigResult } from "@/lib/emails/config";
