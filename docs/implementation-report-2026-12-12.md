# Implementation Report (ROS / hireros.com)

Date: 2026-12-12  
Branch: `main` (pushed to `origin/main`)

## Summary

This report covers the email-system, landing/auth UX, and Google-auth fixes implemented in this work session. It includes what was built, key files, verification performed, deployment/configuration steps required, and known external blockers.

## 1. Resend Email System (Professional Outbox Architecture)

### 1.1 Architecture

Implemented a Resend-based transactional/operational email system using the existing `notification_deliveries` outbox pattern.

- **Config/validation:** `lib/emails/config.ts` validates sender/reply-to/webhook/inbound env config.
- **Resend client:** `lib/emails/client.ts` provides a server-side Resend client when configured.
- **Send transport:** `lib/emails/send.ts`
  - Supports single and batch send payloads.
  - Requires idempotency keys for sends.
  - Retries transient failures (429/5xx/network) with backoff (max 3 attempts, 10s timeout).
  - Normalizes Resend responses (including batch/id handling).
  - Tags messages (`template`, `event`).
- **Delivery orchestrator:** `lib/emails/delivery.ts`
  - Claims/reads queued outbox rows.
  - Builds messages from templates.
  - Sends via Resend.
  - Records provider message id, delivery status, attempts, last error, sent/failed timestamps.
  - Skips safely when not configured/disabled/recipient missing.
- **Webhook handler:** `app/api/email/webhook/route.ts` + `lib/emails/webhooks.ts`
  - `POST /api/email/webhook`.
  - Verifies Resend/Svix signature **before parsing** (raw body, `svix-*` headers).
  - Refuses missing/invalid `RESEND_WEBHOOK_SECRET`.
  - Handles delivery status events (`delivered`, `delayed`, `bounced`, `complained`, `suppressed/failed`).
  - Handles inbound `email.received` events.
  - Returns 500 on processing/store faults (so webhook can retry); ignores unrelated events with 200.
- **Inbound email:** `lib/emails/inbound.ts`
  - Fetches received email content from Resend Received API.
  - Treats inbound content as untrusted data (stored only; no auto-reply, no command execution).
  - Accepts only configured inbound domain.
  - Stores inbound messages in `contact_messages` (`source='email'`, `received_email` metadata).
- **Reply flow:** `lib/actions/contact-replies.ts` / `lib/emails/reply.ts`
  - Admin replies are sent via Resend with idempotent key (`contact-reply/<id>/<digest>`).
  - HTML-escaped content; correct skipped/failed handling.

### 1.2 Outbox / Delivery State

- Outbox status (`notification_deliveries.status`): `queued` / `sent` / `failed` / `skipped`.
- Provider delivery status (`delivery_status`): `delivered` / `delayed` / `bounced` / `complained` / `suppressed` / `failed` (plus null).
- `provider_message_id` stored on accepted send; webhook maps provider id back to delivery row.
- Migration: `supabase/migrations/0009_email_delivery_state.sql`.

### 1.3 Admin Email Management

Admin page: `app/(site)/(admin)/admin/email/page.tsx` (`/admin/email`)

Features:
- Sender identity selection (approved senders): `info@hireros.com`, `support@hireros.com` (`lib/emails/senders.ts`).
- Editable templates (stored in DB via `email_template_settings`):
  - Welcome/onboarding after sign-up (`auth.welcome`)
  - Onboarding/getting started (`auth.onboarding`, optional/disabled by default)
  - Sign-in notice (`auth.signed_in`)
  - Forgot password (`auth.password_reset`, reset link/code always included)
  - Newsletter/marketing template (`marketing.newsletter`, pre-fills marketing form)
- Marketing send form (admin-initiated): audience support (`marketing_opted_in`, `all_customers`), subject/heading/body/CTA/sender.
- Recent deliveries and campaigns view.

Supporting code:
- `lib/actions/email-admin.ts` (save template settings, send marketing campaign)
- `lib/data/email-admin.ts` (load settings/campaigns/deliveries/senders)
- `lib/emails/settings.ts` (load/merge DB template overrides)
- `lib/emails/marketing.ts` (campaign + recipient + outbox creation)

Migration: `supabase/migrations/0010_email_management.sql`, `supabase/migrations/0011_email_template_settings_expand.sql`.

### 1.4 Auth Emails (Signup / Sign-in / Password Reset)

- **Welcome/signup email:** emitted on registration (`auth.welcome`) via `lib/events.ts` + template builder. 
  - Default copy personalized and includes sign-in CTA to `/login`.
  - Uses admin-managed template override when configured.
- **Sign-in email:** emitted on sign-in (`auth.signed_in`) via `lib/events.ts`.
  - Includes sign-in time; admin-manageable template.
  - Currently emitted on sign-in (can be disabled in Admin > Email).
- **Forgot password email:** `lib/actions/auth.ts` builds `auth.password_reset` message and sends via Resend.
  - Uses admin-managed template override.
  - Reset link/code/expiry are always included; template cannot disable password reset.

Templates: `lib/emails/templates.ts`.

### 1.5 Inbound/Support Inbox

- Inbound Resend emails are stored as `contact_messages` with `source='email'` and `received_email` metadata.
- Admin support inbox (`/admin/messages`) shows received-email source/recipient metadata.
- Public contact form RLS tightened to allow only `status='new'` and `source='form'` inserts.

## 2. Landing Page Updates

### 2.1 Hero Copy / CTAs

Updated landing hero (`app/(landing)/page.tsx`):
- Main headline: **Repairs and everyday services, made simple.**
- Supporting headline: **Connecting people who need services with those who have the skills to offer them.**
- Supporting description: **Whether you're looking for affordable everyday services or an opportunity to turn your hobbies, talents and skills into extra income, ROS connects you with people in your local community.**
- CTAs: **Find a service** (`/search`) and **Offer your services** (`/provide`) (replaced previous CTAs).

### 2.2 “How it works” (Customer / Provider Toggle)

Component: `components/landing/how-it-works.tsx` (used on landing page `/#how-it-works`).

Implemented:
- Clickable audience selector with icons:
  - **I need help** (customer) – Search icon
  - **I offer services** (provider) – Wrench icon
- Selector redesigned to compact pill buttons (same scale as main CTA).
- Customer steps:
  1. Post your job
  2. Get offers from verified providers
  3. Choose and get it done
- Provider steps:
  1. Apply and get verified
  2. Find matching jobs and send offers
  3. Do the work and build your reputation
- Added on-brand inline SVG illustrations above each audience description (customer and provider variants).
- Added clear “Choose what applies to you” label.

### 2.3 Landing Main Menu Icons / Consistency

`components/landing/landing-header.tsx`:
- Added icons to main menu/auth actions (desktop + mobile): Find help, Post a job, Offer your services, Community, Log in, Create account, Account, My jobs, Provider dashboard, Sign out.

`app/design-system.css`:
- Normalized landing header menu font sizes so menu items/buttons are consistent.

## 3. Login / Create Account UI

- `components/mend/submit-button.tsx`: supports optional icon.
- `components/forms/auth-forms.tsx`: added icons to auth actions.
  - Login: Log in icon, Forgot password key icon.
  - Create account: UserPlus icon.
  - Reset/password actions: mail/key icons.
- `app/(site)/(auth)/login/page.tsx`: added icons to “Find local help” / “Visit the community” links.

## 4. Google Auth / Callback Fixes

### 4.1 Code changes

`app/(site)/(auth)/auth/callback/route.ts`:
- Logs OAuth callback errors from Supabase.
- Logs code-exchange failures (message/status/name) and thrown exceptions for debugging.
- Syncs Google profile name into `profiles.full_name` on successful sign-in when missing or still email-prefix (uses admin client; respects DB trigger constraints).
- Preserves existing destination logic (`signInDestination`): customers default to `/jobs`, providers to `/provide` (unless switched), admins to `/admin`.

`supabase/config.toml`:
- Added production redirect URLs for `hireros.com`/`www.hireros.com` to local Supabase auth config.

### 4.2 Known External Blocker (Current)

Google sign-in still fails with:
- `error=server_error`
- `error_code=unexpected_failure`
- `error_description=Unable to exchange external code: 4/0A...`

This occurs during Google/Supabase token exchange (before app session is established). It is an external configuration issue, not application code.

Required checks/fixes:
1. **Google Cloud Console → OAuth client (Web app) → Authorized redirect URIs**
   - Must include exactly: `https://eohqgkxnjshnzwadglnh.supabase.co/auth/v1/callback`
2. **Supabase → Authentication → Providers → Google**
   - Enabled, correct Client ID/Secret from the same Google client (re-copy secret if regenerated).
3. **Google OAuth consent screen**
   - If Testing, add the signing-in Gmail as a Test user.
4. **Supabase → Authentication → URL Configuration**
   - Site URL: `https://hireros.com`
   - Redirect URLs include: `https://hireros.com/**` (and `www` if used)
5. Test in incognito on `https://hireros.com/login`.

## 5. Migrations Added

- `supabase/migrations/0009_email_delivery_state.sql` – delivery state fields/indexes and contact message source/RLS tightening.
- `supabase/migrations/0010_email_management.sql` – email template settings/campaigns/marketing opt-in/inbox metadata.
- `supabase/migrations/0011_email_template_settings_expand.sql` – expands managed template keys (password reset/onboarding/newsletter).

## 6. Verification Performed

- `npx tsc --noEmit` (passed after changes)
- `npx vitest run` (passed: 25 files, 249 tests)
- Targeted `eslint` on changed files (passed)
- Updated/ran relevant email tests; fixed welcome-email test expectations to match new welcome copy/CTA.
- Local DB migrations applied during work:
  - Stack DB: `postgresql://postgres@127.0.0.1:55433/app` (applied migrations; PostgREST schema reloaded)
  - Scratch RLS DB: `postgresql://postgres@127.0.0.1:55432/app` (RLS suite passed earlier in session; migration 0011 also applied)

## 7. Git / Deployment

Recent commits pushed to `origin/main`:
- `1739065` feat(email): add Resend email system and admin email tools
- `ebf9e06` style(email): personalize default welcome email copy
- `3b10f85` feat(email): add admin-managed password reset onboarding and newsletter templates
- `f09071a` style(landing): clarify how-it-works audience selection
- `51cc3ee` style(landing): redesign how-it-works audience buttons
- `f9ee3d2` style(auth): add icons to login and create account actions
- `ce62b4d` style(landing): add icons to landing main menu links
- `f0f0e77` style(landing): add how-it-works audience illustrations
- `904a873` fix(auth): add production redirect URLs to supabase config
- `cc9bfbe` style(landing): make how-it-works toggle buttons compact
- `833a781` fix(auth): log google auth callback exchange failures
- `a37a470` style(landing): make landing header menu font sizes consistent
- `d813d80` fix(auth): sync google profile name on sign-in

Vercel redeploy is expected from GitHub pushes (manual redeploy may be used if needed).

## 8. Production Configuration Checklist (Still Required)

### Email / Resend
- Apply hosted Supabase migrations: `0009`, `0010`, `0011`.
- Set Vercel env vars:
  - `RESEND_API_KEY`
  - `EMAIL_FROM` (e.g. `Repairs and Other Services <info@hireros.com>`)
  - `EMAIL_REPLY_TO=support@hireros.com`
  - `RESEND_WEBHOOK_SECRET`
  - `RESEND_INBOUND_DOMAIN=hireros.com` (for inbound capture)
  - `NEXT_PUBLIC_SITE_URL=https://hireros.com`
- Resend domain DNS verification for `hireros.com`.
- Resend webhook endpoint: `https://<your-domain>/api/email/webhook` (delivery events + `email.received`).
- Resend Receiving/MX configured for inbound email.
- Confirm admin email templates/senders in `/admin/email`.

### Google Auth
- Fix Google/Supabase OAuth exchange config (see section 4.2).
- Ensure Vercel Supabase env vars are correct (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, server-side keys as required).

## 9. Notes / Risks

- Marketing opt-in defaults to false; no customer-facing marketing unsubscribe/preferences UI was added.
- Inbound email is stored as untrusted content only.
- Sign-in email is sent on every sign-in unless disabled in Admin > Email.
- Google sign-in currently blocked by external OAuth exchange configuration; code-side logging/name-sync/redirect logic is in place.

## 10. Session Requests & Outcomes (Detailed)

### 10.1 Requests handled

1. **Implement professional Resend email system** for existing email functionalities (signup/sign-in/marketing/admin send-receive) using Resend.
2. **Landing page hero update** with exact requested copy/CTAs:
   - “Repairs and everyday services, made simple.”
   - “Connecting people who need services with those who have the skills to offer them.”
   - “Whether you're looking for affordable everyday services or an opportunity to turn your hobbies, talents and skills into extra income, ROS connects you with people in your local community.”
   - CTAs: **Find a service**, **Offer your services**
3. **How it works for customers and providers** with clickable selection/toggle.
4. **Update GitHub and redeploy to Vercel** (pushed commits to `main`; Vercel auto-deploy expected).
5. **Test sending/receiving** using provided emails.
6. **Customize welcome email template** and link to authentication.
7. **Add forgot password, onboarding, sign-in, newsletter email templates** in admin dashboard.
8. **Redesign How it works buttons** (icons + smaller/compact size).
9. **Add icons to login/create account** and landing main menu.
10. **Add illustrations above How it works audience descriptions**.
11. **Fix Google auth redirect issue** (config guidance + callback logging/name sync code fixes).
12. **Generate detailed report in MD and PDF**.

### 10.2 Email send/receive test results

- **Test welcome send to `hellofixnear@gmail.com`**: accepted by Resend (message id `01a26a3f-38f6-7047-bf6a-9fc9a8184b17`).
- **Test welcome send to `ayodejioladimejioladimeji@gmail.com`**: accepted by API request but **bounced/suppressed** by Resend because recipient address does not exist (`Recipient not found`). Message id: `01a26a40-e3bc-75c7-ba7b-68eb539c1ff7`. (No further sends should be made to invalid addresses.)
- **Receiving test instruction**: send from user Gmail to `info@hireros.com` / `support@hireros.com`, then check Admin > Support inbox (`/admin/messages`). Inbound capture depends on Resend Receiving/MX + `RESEND_INBOUND_DOMAIN` + webhook `email.received`.

### 10.3 Google auth troubleshooting (observed)

- Initial reported redirect: `http://localhost:3000/login#error=...Unable+to+exchange+external+code...` (indicates Supabase Site URL/redirect fallback misconfiguration).
- Supabase redirect URLs shown by user (configured):  
  - `https://hireros.com/auth/callback`  
  - `https://hireros.com/**`  
  - `https://www.hireros.com/auth/callback`  
  - `https://www.hireros.com/**`  
  - `https://hireros.com/auth/callback?next=/reset-password`
- Vercel log error reported: `[auth] Supabase OAuth callback failed { error: "server_error", code: "unexpected_failure", description: "Unable to exchange external code: 4/0A..." }`
- Supabase callback URL provided by user: `https://eohqgkxnjshnzwadglnh.supabase.co/auth/v1/callback` (must be in Google Cloud OAuth client authorized redirect URIs).
- User reported “Invalid Redirect: cannot contain whitespace” when adding URL (formatting issue) then confirmed added in Google.
- Latest observed symptom: redirected to `https://hireros.com/?error=server_error...` with same exchange error — still external Google/Supabase OAuth exchange config issue.

### 10.4 Current status

- Code changes requested in this session are implemented and pushed to `main`.
- Email system code is in place; production Resend/Supabase/Vercel/domain config must be completed for live sending/receiving.
- Google sign-in code path is instrumented and name-sync/redirect logic is correct; Google OAuth exchange must be fixed in Google Cloud/Supabase config before sign-in completes.
