import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabase } from "@/lib/supabase/server";
import type { AnalyticsEvent } from "@/lib/analytics";

const CACHE_TTL_MS = 60_000;

type AnalyticsCache = {
  cached: { value: boolean; expiresAt: number } | null;
  version: number;
};

/**
 * Next can load this module once for a server action and again for a route
 * handler. A module local would then be reset in one copy only. Keeping the
 * cache on globalThis means every copy in the process sees the same switch.
 */
const globalForAnalytics = globalThis as unknown as {
  __rosAnalyticsCache?: AnalyticsCache;
};
const store = (globalForAnalytics.__rosAnalyticsCache ??= {
  cached: null,
  version: 0,
});

/**
 * Clears the cached switch. An admin action that changes the setting calls
 * this so the change takes effect immediately instead of after the TTL.
 */
export function clearAnalyticsCache() {
  store.version += 1;
  store.cached = null;
}

/**
 * Analytics are off until an admin switches them on in the admin area. The
 * switch is the `analytics_provider` site setting. `first-party` means our
 * own cookie free collector.
 */
export async function isAnalyticsEnabled() {
  if (!isSupabaseConfigured()) return false;
  if (store.cached && store.cached.expiresAt > Date.now()) {
    return store.cached.value;
  }

  // A read that started before an admin changed the setting must not write
  // its stale answer back into the cache after the reset.
  const readVersion = store.version;
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "analytics_provider")
    .maybeSingle();

  const value = (data as { value: string } | null)?.value === "first-party";
  if (readVersion === store.version) {
    store.cached = { value, expiresAt: Date.now() + CACHE_TTL_MS };
  }

  return value;
}

/**
 * Records an event from a server action.
 *
 * The collector in the browser cannot be used when the action redirects, so
 * the events that follow a write are recorded here instead. The rules match
 * the collector: first party, no cookie, no IP address, no user id.
 */
export async function recordEvent(
  event: AnalyticsEvent,
  path?: string,
  props: Record<string, unknown> = {},
) {
  if (!isSupabaseConfigured()) return;
  if (!(await isAnalyticsEnabled())) return;

  const supabase = await createServerSupabase();
  await supabase.from("analytics_events").insert({
    event,
    path: path ?? null,
    props,
  });
}
