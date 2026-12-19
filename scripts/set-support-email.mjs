#!/usr/bin/env node
/**
 * Set the public support mailbox on the hosted project.
 *
 * The support address is a `site_settings` value, and the admin settings
 * page can edit it — but only by an admin, and the change then has to be
 * made in the browser. This script does the same thing from the command
 * line, so the address can be set once during setup and changed again
 * later without anyone having to sign in to the admin area first.
 *
 * Usage:
 *   npm run hosted:support-email -- support@hireros.com --yes
 *
 * It reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` from
 * `.env.local` first, then `.env`, matching Next.js's environment-file
 * precedence, and refuses to run against the local stack.
 *
 * A placeholder address is refused. `hello@example.com` is not a monitored
 * inbox, and the whole point of this script is to replace one.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Which environment file to read.
 *
 * `.env.local` comes first because that is what Next.js reads and it is
 * usually pointed at the local stack. When the hosted project is the target
 * and `.env.local` holds the local URL, `ROS_ENV_FILE=.env` selects the
 * hosted credentials instead.
 */
const requestedEnvFile = process.env.ROS_ENV_FILE;
const envPath = requestedEnvFile
  ? path.join(root, requestedEnvFile)
  : [path.join(root, ".env.local"), path.join(root, ".env")].find((candidate) =>
      existsSync(candidate),
      );

const PLACEHOLDER_DOMAINS = [
  "example.com",
  "example.org",
  "example.net",
  "example.test",
  "localhost",
];

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function isPlaceholderDomain(address) {
  const domain = address.split("@")[1] ?? "";
  return PLACEHOLDER_DOMAINS.some(
    (placeholder) => domain === placeholder || domain.endsWith(`.${placeholder}`),
  );
}

function readEnv() {
  if (!envPath) {
    fail(`.env (or .env.local) is missing. Copy .env.example to .env first.`);
  }

  const env = {};
  for (const rawLine of readFileSync(envPath, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const equals = line.indexOf("=");
    if (equals === -1) continue;

    const key = line.slice(0, equals).trim();
    let value = line.slice(equals + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

const address = process.argv[2];

if (!address) {
  fail(
    "Which address should be the public support mailbox?\n" +
      'Usage: npm run hosted:support-email -- support@hireros.com --yes',
  );
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
  fail(`"${address}" is not a valid email address.`);
}

if (isPlaceholderDomain(address)) {
  fail(
    `"${address}" uses a placeholder domain. That is not a monitored inbox, ` +
      "so the public site would be showing an address nobody reads. Give the " +
      "real ROS support address instead.",
  );
}

if (!process.argv.includes("--yes")) {
  fail(
    `This will set the public support address to ${address}.\n` +
      'Re-run with "npm run hosted:support-email -- ' + address + ' --yes" to confirm.',
  );
}

const env = readEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !secretKey) {
  fail(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env or .env.local.",
  );
}

if (!url.startsWith("https://")) {
  fail(
    `This script is for the hosted project, but .env points at ${url}. ` +
      "Switch to the hosted URL first.",
  );
}

const admin = createClient(url, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: existing, error: readError } = await admin
  .from("site_settings")
  .select("value")
  .eq("key", "support_email")
  .maybeSingle();

if (readError) fail(`Reading the current value failed: ${readError.message}`);

if (existing?.value === address) {
  console.log(`The public support address is already ${address}. Nothing to do.`);
  process.exit(0);
}

if (existing?.value) {
  console.log(`Changing the public support address from ${existing.value}.`);
}

const { error } = await admin
  .from("site_settings")
  .upsert({ key: "support_email", value: address }, { onConflict: "key" });

if (error) fail(`Setting the support address failed: ${error.message}`);

const { data: check, error: checkError } = await admin
  .from("site_settings")
  .select("value")
  .eq("key", "support_email")
  .maybeSingle();

if (checkError || check?.value !== address) {
  fail("The value was written but did not read back. Check the database.");
}

console.log(`\nDone. The public support address is ${address}.`);
console.log(
  "Set SUPPORT_EMAIL to the same value in Vercel, so the address does not " +
    "depend on the database alone.",
);
