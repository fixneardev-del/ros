import { spawnSync } from "node:child_process";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Playwright runs from the project root.
const root = process.cwd();

export const DEMO_PASSWORD = "password123";

export const ACCOUNTS = {
  admin: "admin@example.com",
  customer: "customer@example.com",
  provider: "provider@example.com",
  pending: "pending@example.com",
} as const;

export type AccountKey = keyof typeof ACCOUNTS;

/**
 * The stack keys. The web server exports them, and the local stack script can
 * print them, so the tests work whether they run locally or in CI.
 */
function stackEnv() {
  const fromEnvironment = {
    url: process.env.E2E_SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.E2E_SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SECRET_KEY,
  };

  if (fromEnvironment.url && fromEnvironment.key) return fromEnvironment;

  const result = spawnSync(
    path.join(root, "scripts", "local-supabase.sh"),
    ["env"],
    { encoding: "utf8" },
  );

  const parsed: Record<string, string> = {};
  for (const line of (result.stdout ?? "").split("\n")) {
    const index = line.indexOf("=");
    if (index > 0) parsed[line.slice(0, index)] = line.slice(index + 1);
  }

  return {
    url: fromEnvironment.url ?? parsed.NEXT_PUBLIC_SUPABASE_URL,
    key: fromEnvironment.key ?? parsed.SUPABASE_SECRET_KEY,
  };
}

let client: SupabaseClient | null = null;

/**
 * A server-side client, used to read the rows a user action is supposed to
 * have written. RLS is bypassed, so the tests see the truth.
 */
export function adminClient() {
  if (client) return client;

  const { url, key } = stackEnv();
  if (!url || !key) {
    throw new Error(
      "The Supabase keys are missing. Start the local stack with scripts/local-supabase.sh start.",
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return client;
}

export async function countRows(table: string) {
  const { count, error } = await adminClient()
    .from(table)
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(`Could not count ${table}: ${error.message}`);
  return count ?? 0;
}

export async function rowsFor(table: string, column: string, value: string) {
  const { data, error } = await adminClient()
    .from(table)
    .select("*")
    .eq(column, value);
  if (error) throw new Error(`Could not read ${table}: ${error.message}`);
  return data ?? [];
}

/**
 * Creates a real account through GoTrue, so the same trigger that runs for a
 * registration creates the profile and notification preferences. The tests
 * delete these accounts again, which cascades to everything they own.
 */
export async function createUser(name: string, email: string) {
  const { data, error } = await adminClient().auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  if (error) throw new Error(`Could not create ${email}: ${error.message}`);
  return data.user.id;
}

export async function deleteUser(id: string) {
  const { error } = await adminClient().auth.admin.deleteUser(id);

  // A test that already cleaned up should not fail its finally block.
  if (error && !/not found/i.test(error.message)) {
    throw new Error(`Could not delete user ${id}: ${error.message}`);
  }
}

export async function categoryBySlug(slug: string) {
  const { data, error } = await adminClient()
    .from("service_categories")
    .select("id, name, slug, requires_extra_checks")
    .eq("slug", slug)
    .single();

  if (error) throw new Error(`Could not read category ${slug}: ${error.message}`);
  return data;
}

export async function createProvider(options: {
  userId: string;
  displayName: string;
  categoryIds: string[];
  districts?: string[];
  status?: "pending" | "approved" | "rejected" | "suspended";
}) {
  const { error } = await adminClient().from("provider_profiles").insert({
    user_id: options.userId,
    provider_type: "individual",
    display_name: options.displayName,
    bio: "QA provider profile used to exercise the admin and account flows.",
    service_districts: options.districts ?? ["G12"],
    status: options.status ?? "pending",
    declaration_accepted_at: new Date().toISOString(),
  });

  if (error) throw new Error(`Could not create provider: ${error.message}`);

  const { error: servicesError } = await adminClient()
    .from("provider_services")
    .insert(
      options.categoryIds.map((categoryId) => ({
        provider_id: options.userId,
        category_id: categoryId,
      })),
    );

  if (servicesError) {
    throw new Error(`Could not create provider services: ${servicesError.message}`);
  }
}

export async function createJob(options: {
  customerId: string;
  categoryId: string;
  title: string;
  description: string;
  postcode: string;
  district: string;
  status?: "open" | "receiving_offers" | "closed";
}) {
  const { data, error } = await adminClient()
    .from("job_requests")
    .insert({
      customer_id: options.customerId,
      category_id: options.categoryId,
      title: options.title,
      description: options.description,
      postcode: options.postcode,
      postcode_district: options.district,
      timeframe: "flexible",
      status: options.status ?? "open",
    })
    .select("id")
    .single();

  if (error) throw new Error(`Could not create job: ${error.message}`);
  return data.id as string;
}

export async function createOffer(options: {
  jobId: string;
  providerId: string;
  message: string;
  pricePence?: number | null;
  status?: "submitted" | "accepted" | "declined" | "withdrawn";
}) {
  const { data, error } = await adminClient()
    .from("provider_offers")
    .insert({
      job_id: options.jobId,
      provider_id: options.providerId,
      message: options.message,
      indicative_price_pence: options.pricePence ?? null,
      status: options.status ?? "submitted",
    })
    .select("id")
    .single();

  if (error) throw new Error(`Could not create offer: ${error.message}`);
  return data.id as string;
}

export async function deleteJob(id: string) {
  const { error } = await adminClient()
    .from("job_requests")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`Could not delete job ${id}: ${error.message}`);
}

export async function deleteCategory(id: string) {
  const { error } = await adminClient()
    .from("service_categories")
    .delete()
    .eq("id", id);
  if (error) throw new Error(`Could not delete category ${id}: ${error.message}`);
}
