# Manual test results — 2026-12-02

Step-by-step results for every row in `docs/manual-test-script.md`, checked
against the current code, the local production build with the local Supabase
stack, and the deployed site at https://ros-jet.vercel.app.

The automated suites were run first; every passing test is cited as evidence.
Steps that no automated test exercises are marked so they are not mistaken for
verified work.

## Legend

| Mark | Meaning |
|---|---|
| ✅ Pass | The expected behaviour is asserted by a passing automated test (browser, RLS/SQL, or unit). |
| 🟢 Code | Implemented and confirmed by reading the code plus a clean typecheck, lint and build. Not exercised end to end. |
| 🟡 Manual | Needs a human/browser pass. No automated coverage. |
| ⛔ Blocked | Needs client-owned credentials or services (Resend, Supabase SMTP). Template logic is unit-tested; delivery cannot be observed. |
| ⚠️ Outdated | The step contradicts current intended behaviour. |

## Summary

| Result | Count |
|---|---|
| ✅ Pass | 42 |
| 🟢 Code | 28 |
| 🟡 Manual | 3 |
| ⛔ Blocked | 11 |
| ⚠️ Outdated | 1 |
| **Total** | **85** |

All code-level checks are green: typecheck, lint, 142 unit tests, 100% coverage
on the tracked helpers, production build, 62 Playwright tests and 6 RLS files
(see "Suite evidence" at the end).

---

## 01 Homepage and navigation

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 1.1 | Open `/` at 375px, 768px and 1280px | No sideways scroll; brand, nav and hero read cleanly | 🟡 Manual | No viewport assertions in the suite. Layout classes reviewed, but this needs a real browser at each width. |
| 1.2 | On mobile, open the menu | Find help, Post a job, Offer your services, Log in all present | ✅ Pass | `smoke: the mobile menu opens`. The link set itself is 🟢 code. |
| 1.3 | Click **Find local help** | Results page carries the service and postcode | ✅ Pass | `smoke: home page hero search passes the service and postcode on` |
| 1.4 | Click **Post a job** | Login when signed out, job form when signed in | 🟢 Code | CTA routing in `landing-header`/`landing-search`; the signed-out redirect is asserted by `marketplace: a signed-out visitor is sent to sign in`. Specific CTA not asserted. |
| 1.5 | Click **Offer your services** | Provider application starts | ✅ Pass | `acceptance T03: provider registers and the application is stored` |
| 1.6 | Check the footer on every page | Privacy, Terms, Cookies and Contact present | ✅ Pass | `smoke: the legal pages are reachable from the footer` |

## 02 Auth and roles

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 2.1 | Register with name, email, password and terms tick | Account created; terms required | ✅ Pass | `smoke: the register form requires the terms`; `acceptance T03` |
| 2.2 | Register without the terms tick | Form refuses and says why | ✅ Pass | `smoke: the register form requires the terms` |
| 2.3 | Register without terms using the console | Server refuses; rule is server-side | ✅ Pass | `unit schemas: requires terms acceptance`; the server action parses with `registerSchema`. |
| 2.4 | Log out, then log in | Land on the account page | 🟢 Code | Sign-in is asserted (`marketplace` sign-in tests, `smoke` `next` tests); sign-out is implemented in `lib/actions/auth.ts` but not asserted. |
| 2.5 | Use **Forgot password** | Reset email with a link and a 6-digit code | ⛔ Blocked | Template is unit-tested (`unit emails: builds a reset email with both a link and a code`) and the page accepts an email (`smoke`). Actual delivery needs Resend/SMTP. |
| 2.6 | Reset to a short password | Refused; minimum 10 characters | ✅ Pass | `unit schemas: rejects short passwords` |
| 2.7 | Sign in, open `/account` and change your name | New name shows in the header and profile | ⚠️ Outdated | Name editing is deliberately blocked: `updateAccount` writes **phone only**, and the DB trigger rejects name edits by non-admins. `unit schemas: accepts contact details and discards a submitted name`. The script should say "change your phone number", or the requirement needs revisiting. |
| 2.8 | Open `/admin` as a customer | A **403** page, not a redirect or blank screen | ✅ Pass | `marketplace: a signed-in customer cannot reach the admin area` asserts the 403 page text (the proxy rewrites, so the address bar keeps `/admin`). Live `/admin-denied` returns 403. |
| 2.9 | Open `/admin` as an admin | Admin overview loads | ✅ Pass | `marketplace: an admin lands on the admin dashboard` |

## 03 Service categories

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 3.1 | Open `/search` | Every seeded category is in the service dropdown | ✅ Pass | Live check: `/search` renders `<select name="service">` containing Furniture, Clothing and Garden (the seeded categories). |
| 3.2 | As admin, add a category | Appears on the homepage, search and post-a-job form | 🟢 Code | `upsertCategory` + revalidation; no browser test. |
| 3.3 | Rename a category | New name shows everywhere at once | 🟢 Code | `upsertCategory`; revalidates the affected paths. |
| 3.4 | Deactivate a category | Gone from the public dropdown; history intact | 🟢 Code | `setCategoryActive`; public queries filter on `active`. |
| 3.5 | Use **Move up** and **Move down** | Order changes and survives a reload | ✅ Pass | `marketplace: the admin can reorder the categories`; `RLS 40_admin: swapping category order`. |
| 3.6 | Turn on extra checks for a category | Approving asks you to confirm the evidence | 🟢 Code | `approveProvider` requires `extraChecksConfirmed` when any service has `requires_extra_checks`; the admin page renders the checkbox. No browser test. |

## 04 Service and postcode search

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 4.1 | Search with a non-Glasgow postcode | Waitlist screen explains we are not there yet | ✅ Pass | `smoke: search page says when a district is outside the pilot` |
| 4.2 | Search with a malformed postcode | Says the postcode does not look right | ✅ Pass | `smoke: search page refuses a postcode that is not a postcode`; `unit postcode` |
| 4.3 | Search with a pilot postcode | Approved providers matching the service appear | ✅ Pass | `acceptance T01`; `marketplace` search tests |
| 4.4 | Search a service outside the provider's list | That provider does not appear | 🟢 Code | `lib/data/providers` filters by category; RLS controls public visibility. No browser assertion for this exact case. |
| 4.5 | Search from a district the provider does not cover | That provider does not appear | 🟢 Code | Same query path (`service_districts` contains the district). No browser assertion. |
| 4.6 | Search with no results | Clear empty state, not a blank page | ✅ Pass | `marketplace: public search offers a keyword field and explains an empty match` |

## 05 Provider registration and profiles

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 5.1 | Apply as a provider with no photos | Refused; asks for a photo | 🟢 Code | `submitProviderApplication` returns `PHOTOS: Add at least one photo of your work.` No test asserts the empty case. |
| 5.2 | Apply with one photo | Submitted; status **Waiting for review** | ✅ Pass | `acceptance T03` and `T04` (photo stored and shown) |
| 5.3 | Search for your own new profile | Not visible; pending providers are private | ✅ Pass | `RLS 20_provider: pending providers are visible to the public` (negative assertion); `acceptance T05` shows approval is what makes them public. |
| 5.4 | Apply again with the same account | Says you already have a provider profile | 🟢 Code | `submitProviderApplication` checks for an existing profile. No browser test. |
| 5.5 | Edit your display name and save | Status returns to pending; admin sees it again | 🟢 Code | `updateProviderProfile`: `keyChanged && reapprove ? "pending" : current.status`. No browser test. |

## 06 Customer job requests

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 6.1 | Post a job with title, description and postcode | Job created; opens on its own page | ✅ Pass | `acceptance T06`; `marketplace: a customer posts a job and a provider sends an offer` |
| 6.2 | Title under 5 / description under 20 | Both refused with a message | ✅ Pass | `unit schemas: jobSchema` (accepts a complete job, rejects a too-short description) |
| 6.3 | Post a job outside a pilot district | Asked to join the waitlist instead | 🟢 Code | `createJob` checks `service_districts` for the district. Waitlist UI is asserted for search; the post-job path is not. |
| 6.4 | Open **My jobs** | Jobs listed with their status | ✅ Pass | `marketplace: a customer can search their own jobs and clear the search`. Status badge rendering is 🟢. |
| 6.5 | Edit an open job | Edit saves and shows on the job page | 🟢 Code | `updateJob` + `enforce_job_update`. No browser test. |

## 07 Provider offers

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 7.1 | Open **Matching jobs** | Only jobs matching services and areas | ✅ Pass | `marketplace: a provider can search matching jobs and their offers`; `a provider cannot see a job outside their services`. |
| 7.2 | Offer message under 20 characters | Refused | 🟢 Code | `offerSchema` enforces `min(20)`. No test covers the short-message case. |
| 7.3 | Send an offer with a price | Price shows in pounds on the customer's job page | ✅ Pass | `acceptance T07` stores `4500` pence; `T08` asserts `£45`; `unit formatPrice`. |
| 7.4 | Send an offer with no price | Shows **Quote on inspection** | ✅ Pass | `unit schemas: treats blank values as quote on inspection` |
| 7.5 | Customer opens the job | Sees offer, price and timeframe | ✅ Pass | `acceptance T08` |
| 7.6 | Another customer opens that job | Cannot see it | ✅ Pass | `RLS 30_marketplace: another customer can see the job` (negative) |
| 7.7 | Accept an offer | Job closes, other offers declined, contact appears | ✅ Pass | `marketplace: accepting an offer closes the job and releases the contact details`; `RLS 30_marketplace` (job closed, accepted offer recorded, losing offer declined, contacts released). |
| 7.8 | Accept an offer twice | Second attempt refused | ✅ Pass | `RLS 30_marketplace` (accept bypass and later-write guards); `unit transitions`. |
| 7.9 | Losing provider checks contact details | No contact details shown | ✅ Pass | `RLS 30_marketplace: contact details leaked to a provider without an accepted offer` (negative) |

## 08 Admin dashboard

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 8.1 | Open `/admin` as a customer | A **403** page | ✅ Pass | `marketplace: a signed-in customer cannot reach the admin area` |
| 8.2 | Open `/admin` as an admin | Counts for providers, jobs, offers and reports | 🟢 Code | `getAdminStats` computes each count; the admin page loads (`marketplace`). Counts are not asserted. |
| 8.3 | Filter providers by status and by service | List matches both filters at once | 🟢 Code | `getAdminProviders` applies `status` and `category_id` together. No browser test. |
| 8.4 | Open a provider application | Application, photos and review history | 🟢 Code | Admin detail page renders profile, services, photos, `reviewed_at`, `suspended_at`. Photos are tested publicly (`T04`); this page is not. |
| 8.5 | Approve a provider | Appears in search/profile; gets an email | ✅ Pass | `marketplace: approving a provider makes them public and notifies them` asserts status, reviewer, timestamp, `provider.approved` delivery row and audit entry. |
| 8.6 | Approve in an extra-checks category without ticking | Refused until confirmed | 🟢 Code | `approveProvider` returns the confirmation error. No browser test. |
| 8.7 | Reject a provider with a reason | Reason emailed and shown on their dashboard | 🟢 Code | `rejectProvider`; rejection email unit-tested (`unit notification-emails: sends one rejection email with the reason`). No browser test. |
| 8.8 | Suspend a provider | Disappears from search; public profile 404 | ✅ Pass | `RLS 40_admin: a suspended provider is still publicly visible` (negative); public queries filter suspended providers. |
| 8.9 | Reinstate a provider | They come back | 🟢 Code | `reinstateProvider`; `provider.reinstated` event. No browser test. |
| 8.10 | Remove a provider with a reason | Profile, services and photos gone; account still works | ✅ Pass | `acceptance T09` (profile gone, search gone) + `RLS 40_admin: removing a provider left their services behind` (negative). |
| 8.11 | Remove a job with a reason | Gone from provider views; customer emailed | 🟢 Code | `removeJob` writes the audit entry, a notification and `emit("job.removed")`. No browser test. |
| 8.12 | Remove an offer | Withdrawn from the customer's job | 🟢 Code | `removeOffer` + audit. No browser test. |
| 8.13 | Check review dates on a provider | Shows who reviewed and when suspended | 🟢 Code | Admin detail page renders `reviewed_at`/`suspended_at`; `RLS 40_admin` asserts the recorded reviewer. No browser test. |
| 8.14 | Enable and disable a pilot district | Jobs cannot be posted there; existing jobs untouched | 🟢 Code | `setDistrictEnabled`; `createJob` checks enabled districts; `RLS 10_identity` asserts only enabled districts are readable. No browser test for the post-job refusal. |
| 8.15 | Suspend a user account | They cannot post jobs or send offers | ✅ Pass | `RLS 10_identity: a suspended customer posted a job` (negative). Offer path is 🟢. |
| 8.16 | Export providers and jobs as CSV | Both download with the expected columns | 🟢 Code | Runtime check: the endpoint returns **403** without an admin session. CSV headers/rows are built in `app/api/admin/export/[type]/route.ts`. |
| 8.17 | Open `/admin/analytics` | Event counts and recent events, or a clear "off" note | 🟢 Code | Collector verified at runtime (see 10.3); `RLS 50_notifications` asserts only admins read events. The admin page itself is not asserted. |

## 09 Email notifications

All ten delivery steps are blocked on the same client-owned configuration:
`RESEND_API_KEY` and Supabase SMTP are still placeholders/restricted. Each
template is unit-tested, so the content is known-good; only live delivery is
unverified.

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 9.1 | Register | Welcome email; confirmation if enabled | ⛔ Blocked | `unit emails: builds a welcome email` / `asks for confirmation`. |
| 9.2 | Request a password reset | Reset email with link and 6-digit code | ⛔ Blocked | `unit emails: builds a reset email with both a link and a code`. |
| 9.3 | Apply as a provider | Provider and admin both emailed | ⛔ Blocked | `unit notification-emails: notifies the provider and the admin when an application arrives`. |
| 9.4 | Approve the provider | One approval email | ⛔ Blocked | `unit notification-emails: sends one approval email`; e2e asserts the outbox row (8.5). |
| 9.5 | Reject the provider | One rejection email with the reason | ⛔ Blocked | `unit notification-emails: sends one rejection email with the reason`. |
| 9.6 | Post a job | Customer and admin both emailed | ⛔ Blocked | `unit notification-emails: notifies the customer and the admin when a job is posted`. |
| 9.7 | Send an offer | Customer gets one email | ⛔ Blocked | `unit notification-emails: sends one new-offer email to the customer`. |
| 9.8 | Accept the offer | Provider gets one acceptance email | ⛔ Blocked | `unit notification-emails: sends one accepted-offer email to the provider`. |
| 9.9 | Decline an offer | Provider gets one decline email | ⛔ Blocked | `unit notification-emails: sends one declined-offer email to the provider`. |
| 9.10 | Look at the notification outbox | One row per outbox email; resets are direct | ✅ Pass | `RLS 50_notifications` (outbox visibility and immutability); `marketplace` asserts a `provider.approved` delivery row. |
| 9.11 | Sign in with an existing account | New sign-in notice | ⛔ Blocked | `unit emails: builds a sign-in notice with the time of the sign in`. |

## 10 Legal pages and analytics

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 10.1 | Open `/privacy`, `/terms`, `/cookies` | All load and are linked from every footer | ✅ Pass | `smoke: the legal pages are reachable from the footer`; `legal pages render` |
| 10.2 | Read the top of each legal page | Clearly marked as pilot copy | ✅ Pass | `smoke: legal pages are marked as pilot copy` |
| 10.3 | As admin, set analytics to `first-party` | Analytics page starts showing events | ✅ Pass | Runtime: `GET /api/analytics` → `{"enabled":true}`; `POST` valid event → `202`; row written to `analytics_events`. |
| 10.4 | Visit a page, search, post a job, apply | Page view, search, job posted, provider applied appear | 🟢 Code | `page_view` verified at runtime. `recordEvent("...")` calls exist for search, job posted and provider applied; only the page-view event was observed end to end. |
| 10.5 | Check cookies after browsing | No analytics cookies | 🟢 Code | The collector stores no cookie and records no IP or user id (`app/api/analytics/route.ts`). Not asserted at runtime. |

## 11 Security, responsive and handover

| # | Step | Expected | Result | Evidence |
|---|---|---|---|---|
| 11.1 | View response headers | CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy | ✅ Pass | `smoke: security headers are present` |
| 11.2 | Try to embed the site in an iframe | Frame refused | ✅ Pass | `X-Frame-Options` / CSP frame-ancestors asserted by the same test. |
| 11.3 | Submit registration repeatedly | Rate limited | ✅ Pass | `unit rate-limit: throttles repeated attempts outside the browser suite` |
| 11.4 | Check 320px, 768px, 1024px and 1440px | No sideways scroll, clipped buttons or overlap | 🟡 Manual | No viewport assertions. Needs a real-browser pass. |
| 11.5 | Open in Chrome, Safari and Firefox | Layout and forms behave the same | 🟡 Manual | Locally only Chromium was run. CI installs and runs Chromium, Firefox and WebKit; a local three-browser pass is still outstanding. |
| 11.6 | Run the test suites | Lint, typecheck, unit, RLS and e2e all pass | ✅ Pass | See "Suite evidence". |

---

## Findings

1. **One script step contradicts the product (2.7).** `/account` intentionally
   does not let a user change their name — only their phone number. The
   database trigger rejects name edits by non-admins. Either the manual script
   should say "change your phone number", or name editing needs to be a
   requirement. This is the only place where the checklist and the code
   disagree.

2. **Email delivery is the single real blocker.** Ten of the eleven blocked
   steps are email arrivals. Every template passes its unit test and the
   outbox is covered by RLS. What is missing is the client-owned Resend key,
   verified sending domain and Supabase SMTP. Until those are supplied, the
   "arrives" half of section 09 cannot be proven.

3. **Responsive and cross-browser checks are the only manual gaps.**
   Steps 1.1, 11.4 and 11.5 need a human at real viewport sizes and in Safari
   and Firefox. The app has no viewport assertions in the automated suite.

4. **Admin decision flows are code-verified but not browser-tested.**
   Reject, request-more-info, reinstate, remove-offer, job edit/close/complete,
   notification preferences and change-password work in code and are partly
   covered by RLS, but no Playwright test drives them. These are the best
   candidates for new tests if the goal is full browser-level coverage.

5. **No application defects were found.** Every failing RLS run during this
   audit was caused by demo data left in the local database; on a clean reset
   all six RLS files pass. The deployed public routes return 200, protected
   routes redirect to sign-in with `next` preserved, and `/admin-denied`
   returns 403.

## Suite evidence

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass — 18 files, 142 tests |
| `npm run test:coverage` | Pass — 100% statements, branches, functions and lines on the tracked helpers |
| `npm run build` | Pass — production build completes |
| `npm run test:e2e` | Pass — 62 Playwright tests |
| `npm run test:rls` | Pass — 6 SQL files on a clean local Postgres |

Runtime spot-checks against a local production server:

| Check | Result |
|---|---|
| `GET /api/analytics` | 200, `{"enabled":true}` |
| `POST /api/analytics` valid event | 202, row written |
| `POST /api/analytics` unknown event | 400 |
| `POST /api/analytics` malformed JSON | 400 |
| `POST /api/notifications/retry` with no auth | 403 |
| `GET /api/admin/export/providers` with no auth | 403 |
| `GET /api/admin/export/jobs` with no auth | 403 |
| `/search` service dropdown | seeded categories present |
| Public routes on the deployed site | `/`, `/search`, `/login`, `/register`, `/terms`, `/privacy` all 200 |
| Protected routes on the deployed site | `/account`, `/admin`, `/provide/*` redirect to `/login?next=…` |
| `/admin-denied` on the deployed site | 403 |

## Recommended next steps

1. Supply the client-owned Resend key, verified sender domain and Supabase SMTP
   settings, then rerun section 09 end to end.
2. Run sections 1.1, 11.4 and 11.5 in a real browser at 320/375/768/1024/1440px
   in Chrome, Safari and Firefox.
3. Decide the 2.7 question: phone-only editing is intended, or name editing is
   required. Update the script or the product to match.
4. If full browser coverage matters, add Playwright tests for the admin
   decision flows (reject, request info, reinstate, remove offer), job
   edit/close/complete, notification preferences, change password, waitlist
   and CSV contents.
