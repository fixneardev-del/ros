# Decisions

Architecture decisions that should not be re-litigated without a reason. Product scope is in `SPEC.md`; delivery order is in `tasks/plan.md`.

## Product and scope

- **Pilot area is a set of enabled postcode districts.** No distance search, maps or geolocation.
- **Contact details are private until an offer is accepted.** The release happens in a Postgres RPC so it cannot be bypassed by the client.
- **No payments or commission.** Customers and providers agree payment directly.
- **Google is the only social provider.** Added at the client's request on 2026-11-16. Supabase owns the Google client secret; the app only holds the public Supabase key and the `/auth/callback` redirect URL.
- **Providers are independent.** The platform does not guarantee qualifications, insurance or checks unless a profile says so.
- **Money is integer pence.** A null price means "Quote on inspection".
- **Closed and removed jobs are terminal.** So are accepted, declined and withdrawn offers.
- **Provider applications need 1–6 photos.** The wizard and the server both enforce it; the cap is `MAX_PROVIDER_PHOTOS`.
- **Key provider changes go back to review.** With `reapprove_on_key_change` on (the seeded default), changing the display name or provider type returns an approved profile to `pending` until an admin approves it again.

## Architecture

- **Next.js App Router with Server Components for reads.** No client data-fetching library and no global client store.
- **Writes only in Server Actions.** Actions validate with Zod, enforce authorisation, then write.
- **Authorisation is enforced twice.** In the action and in RLS. Neither is treated as optional.
- **Actions return `ActionResult`.** Forms use `useActionState` where typed feedback is needed; simple admin forms redirect with `?ok=` or `?error=`.
- **Notifications use an outbox.** Rows are written first, email is sent in the background with `after`. A failed email never fails the user action.
- **Accepting an offer is one transaction.** `accept_offer` is a Postgres RPC that accepts one offer and declines the others.
- **Session refresh happens in `proxy.ts`.** Next 16 uses `proxy.ts`, not `middleware.ts`.
- **The session is read once per request.** `getSessionContext` is wrapped in React's `cache`, so the layout and the page share one round trip.
- **Search lives in the URL.** Every search box is a plain GET form, so a result set can be linked to, refreshed and shared, and the page stays a Server Component with no client state. The query is cleaned in `lib/search.ts` before it is compared or echoed. Matching happens on the server where the rows are already read; the lists do not paginate, and a list that starts to will move its filter into the database query.

## Admin access

- **A signed-in non-admin gets a real 403.** Next's `forbidden()` is used with `experimental.authInterrupts`. The check sits in the admin **layout**, not in each page, because a check inside a `Suspense` boundary runs after the shell has streamed and the response would be a 200.
- **The proxy makes the status code right.** A check in a layout or a page runs during render, which is after the response has been committed on a streamed page. `proxy.ts` runs before anything renders, so it resolves the role first and rewrites admin routes to `/admin-denied` for anyone who is not an admin. That page calls `forbidden()` before anything renders, which returns a 403.
- **The in-app checks stay.** The proxy is the front door, not the only defence. The admin layout and every admin action still check the role, so a change to the matcher cannot open the admin area.
- **An anonymous visitor is sent to sign in first.** A 403 for someone who has not signed in yet is not useful. The proxy handles this too, so the redirect is a 307 rather than a client side redirect after the page has streamed.
- **Every decision records who and when.** Provider review, provider suspension, provider removal, job removal, offer withdrawal and user suspension all write an actor and a timestamp to the row, not only to the audit log.

## Analytics

- **Analytics are first party and cookie free.** The client had not chosen a hosted tool, so the build records page views, searches, jobs posted and provider applications in our own table. No IP address, no user id, no cookies, no third party script.
- **Analytics are off until switched on.** The `analytics_provider` site setting is set to `first-party` by an admin. The browser asks once per session whether analytics are on, so a site with them disabled sends nothing.
- **No cookie consent banner.** It is only needed if the tool sets cookies. Supabase's session cookie is strictly necessary, and our own analytics set none. If the client later picks a tool that needs consent, the banner is the piece to add.

## Data and security

- **RLS is the second line of defence.** Server actions use the user client; system tasks use the service-role client and return `null` when the key is absent.
- **Status transitions are enforced in SQL triggers.** A provider cannot approve themselves; a customer cannot change moderation fields or `accepted_offer_id` directly.
- **Providers may delete their own pending profile.** This supports cleanup when an application fails part-way. Cascades remove services and photos.
- **Storage buckets are public for provider photos and private for job photos.** Storage policies mirror the table policies.
- **The first admin is promoted server-side.** The owner is the account whose email is `ADMIN_NOTIFICATION_EMAIL`. The profile trigger creates customer profiles, so promotion must bypass the trigger or use the service role.
- **The migration states its own grants.** Supabase grants table access by project default, but the migration grants explicitly so it behaves the same on a clean project. The three RPCs are revoked from `public` and `anon` and granted only to `authenticated`.
- **The accept bypass is scoped to one call.** `accept_offer` sets a trigger bypass so it can update offers and the job in one transaction, then clears it. Without the reset, a customer could repoint `accepted_offer_id` later in the same transaction.

## Email

- **The email layer has three parts and one owner.** `lib/emails/config.ts` resolves the settings and decides whether email is really configured, `lib/emails/client.ts` owns the transport, the error classification and the retry, and `lib/emails/send.ts` turns a template into a request. Nothing else calls the Resend API, so the rules about keys, retries and idempotency live in one place.
- **Every send carries an idempotency key.** The outbox row is the identity of a send (`notification/<row id>`), so a retry returns the first response instead of a second email. The password reset uses the token hash and an admin reply uses a digest of the reply text, because those are not written to the outbox.
- **Only a transient failure is retried inside the request.** A rate limit or a server fault is retried with exponential backoff and jitter, up to three attempts. A validation error, a rejected key or an exhausted quota is not, because it would not succeed on a second try. The outbox keeps those rows retryable, so the scheduled run picks them up instead.
- **The outbox records two different things.** `status` is the lifecycle of the row — queued, sent, failed or skipped — and `delivery_status` is the verdict from the receiving mail server — delivered, delayed, bounced, complained, suppressed or failed. Mixing them would make a hard bounce look like a row that could still be retried, and a soft delay look like a failure.
- **The provider message id links a delivery to its row.** It is stored the moment the send is accepted, and the webhook finds the outbox row by it. Without it the app could only claim a message was accepted, which is not the same as saying it arrived.
- **A webhook is verified before it is read.** `/api/email/webhook` checks the signature against `RESEND_WEBHOOK_SECRET` and refuses every request when the secret is missing, because a missing secret is a setup fault and not a reason to trust a stranger. The body is read as text rather than parsed as JSON, because the signature covers the exact bytes that were sent.
- **Both webhook header families are accepted.** Resend has used `svix-*` and `webhook-*` at different times. A header rename must not look like a forgery, so either set is read.
- **Inbound mail is data, never an action.** A message that arrives by email is stored in the support inbox for an administrator. Nothing in the body is executed, interpreted or answered automatically, only mail addressed to the configured inbound domain is accepted, and the body is trimmed before it is stored.
- **The public contact form cannot claim to be email.** The insert policy requires `source = 'form'`, so only the service role — and therefore only the webhook — can write a message that arrived by email.
- **Retries go out as one batch.** The retry route sends its rows in a single permissive batch request, so one bad recipient does not cancel the others. The batch key is derived from the rows it contains, so a repeated run returns the first response instead of sending a second copy.
- **A failed send is reported as a failure.** The admin reply used to answer "Reply sent" whatever the provider did. It now says the reply is saved but could not be emailed, and the reply text is escaped before it goes into the HTML body.
- **Email templates stay in one file.** `lib/emails/templates.ts` builds the HTML and text as strings. React Email was removed as unused weight, and moving to Resend-hosted templates later is a change to that one file.

## Testing

- **The RLS suite is SQL, not TypeScript.** The plan called for helper functions that build anon, customer, provider and admin clients. The suite instead runs as SQL against a real Postgres, switching role and the JWT subject claim to simulate each signed-in user. Testing where the rules are enforced is tighter, needs no extra dependency, and cannot silently skip.
- **The RLS runner fails when the database is unreachable.** A skipped RLS suite would look like a passing one, so the runner exits non-zero instead.
- **The RLS suite runs in one transaction and rolls back.** The database is left untouched after a pass or a failure.

## Design

- **Design tokens are CSS variables.** This lets the proposal palette ship without hard-coding it into components.
- **Fonts are Archivo (display) and Atkinson Hyperlegible Next (body).** Loaded with `next/font/google`.
- **shadcn/ui is not installed.** Lightweight Tailwind primitives are hand-rolled to avoid unapproved dependencies. Revisit if the client approves the dependency.
- **`cacheComponents` and `partialPrefetching` stay enabled.** Dynamic reads sit inside `<Suspense>` boundaries.
- **The landing design system is scoped, and it now covers the public, auth and job pages.** The client supplied `.context/frontend/landing.md`, first for the landing page and then for every public, auth and job page. The shared stylesheet lives in `app/design-system.css`; a `.studio` wrapper in `app/studio.css` remaps the Tailwind theme variables (colour, font, radii) and adds the shape language. `app/globals.css` uses `@theme` rather than `@theme inline` so utilities emit `var(--color-*)` and the remap works. The customer, provider and admin dashboards use the same system through their own `.dash` scope.
- **The customer, provider and admin dashboards use the frontend design system.** The Movexa dashboard design system was removed on 5 December 2026 and replaced by the one the client supplied in `.context/frontend/landing.md`, so the signed-in surfaces now match the public pages. `components/shells/dash-shell.tsx` loads the shared landing stylesheets (`app/design-system.css` and `app/ros-landing.css`) alongside `app/dash.css`, so the header, the buttons and the forms are the landing ones rather than a second set of rules. `app/dash.css` implements the rest of that design in the `.dash` scope: the 2px ink outlines, the pill buttons with their hard offset shadows, the outlined cards and the dashboard layouts. All four signed-in groups (customer, provider, admin and the shared pages) use it, with a per-variant header nav. URLs are unchanged.
- **The dashboards have no footer.** A signed-in page is a working page, not a brochure: the header carries the navigation and the notification bell, and the content ends where the work ends. The landing footer belongs to the public site (`/`, the public pages and the auth pages). Removing it also removed the problem of the footer linking to pages an account cannot open, such as "Matching jobs" for a customer who is not an approved provider.
- **The notification bell is on every dashboard screen, including on a phone.** The header actions are hidden below 560px, so the mobile menu carries the bell and the unread count as a row of its own. Without it the unread count was only reachable by going to the account page.
- **The dashboard theme overrides shared utility classes inside its own scope.** `.dash` remaps `--color-*`, `--font-*` and `--radius-*`, and the unlayered rules in `app/dash.css` override the Tailwind utilities emitted from `app/globals.css`. Heading rules are written at element specificity and the text-size overrides use `:where()`, so an `h2` with `text-xl` still renders at the heading size rather than the utility size.
- **The dashboard uses no chart library and no fake global search.** The analytics event mix is a CSS bar chart over the real recorded totals. The marketplace search needs both a service and a postcode, so a single free-text header field would not work; the customer header links to the real search page instead. No dependency was added.
- **The dashboard canvas is white throughout.** The Movexa floating shell and its darker page backdrop are gone, so the dashboard sits on the same white canvas as the public pages with no frame around it, at the same 1180px container width.
- **The dashboard draws the landing design's shape language, not a second one.** `.context/frontend/landing.md` describes a playful, editorial system: 2px ink outlines, pill actions, hard offset shadows and rounded geometry. `app/dash.css` applies exactly that inside the `.dash` scope, using the palette in `app/theme.css` for the colours. A filled action is a brand green pill with a 2px ink outline and a `0 3px 0` shadow; a card is a white surface with a 2px ink outline and a `0 4px 0` shadow, or `6px 6px 0` when the card is also a link; badges and filters are pills with a 1.5px outline. The dashboard therefore reads as the same product as the landing page while keeping its own stylesheet.
- **Accent text in the dashboard is the deep green, not the bright brand fill.** The brand green `#2FAE6B` reaches only 2.9:1 on white, so `.dash` maps the kicker and every `text-primary` utility to `--color-success-fg` (`#14643C`, 7.2:1). Buttons, dots, bars and the unread badge keep the bright fill, where the text is ink and the pairing clears AA. The `studio` scope keeps its existing values, so the public pages are unchanged.
- **Session reads are request-time by design.** `getSessionContext()` calls `await connection()`, because the Supabase auth client compares the session expiry against the current time and a value that changes between renders cannot be baked into a static shell.
- **React 19 clears a form after a server action, so the sign-in form cancels that reset.** React resets a form's uncontrolled fields once the action settles, whether the action succeeded or refused the input, so a person who mistyped their password lost the email address they had typed. `components/forms/use-preserved-form.ts` cancels the reset and clears the form deliberately once the action has succeeded. It is wired into the sign-in form so far; the long forms still need it.
- **Route groups own their chrome.** `(studio)` and `(auth)` render `components/shells/studio-shell.tsx` with the landing header and footer; `(customer)`, `(provider)` and `(admin)` render `components/shells/dash-shell.tsx`. URLs are unchanged. `jobs/[id]` and `account` sit in `(shared)` because both sides open them; `provide/apply` sits in `(studio)` because it is public onboarding, not a provider dashboard page.
- **Approval decides what an account may open; the page decides the navigation.** `lib/dashboard-role.ts` separates the two ideas that used to be conflated. `canUseProviderDashboard` is true for an approved provider, `canUseCustomerDashboard` for every signed-in account that is not the admin, and `hasProviderApplication` is the intent signal that says the person wants to offer services. `lib/supabase/session.ts` and `lib/permissions.ts` both gate on those capabilities and now agree with each other, instead of each keeping its own copy of the rule. `active_dashboard` is a saved preference, not a permission: it decides where sign-in lands and which navigation a shared page shows.
- **The navigation always belongs to the page you are on.** A customer page shows customer links and a provider page shows provider links; only the shared pages follow the account's current dashboard. Every entry leads somewhere the account can actually open, so an account that has not been approved is never offered "Matching jobs" or "My offers", and an applicant is sent to their own application rather than to a page that would bounce them. This replaced the earlier "one account has one dashboard" rule, which produced dead links: the account page offered "Customer dashboard" to a provider whose saved preference bounced the link straight back, and "Provide services" to an applicant who was redirected to the account page. It also had locked applicants out of their own profile, so the admin's "Ask for more information" email pointed at a page they could not use.
- **Provider onboarding stays on the public site.** Customers reach provider features through the public "Offer your services" link, which renders in the studio shell. A customer who has never applied sees that one entry and no provider navigation; once an application exists it becomes a link to the application and its status. We deliberately did not add an admin "create provider" flow because the public application already exists.
- **Shared components gain inert hooks, never studio-only or dashboard-only classes.** `Button`/`ButtonLink` carry `btn` and `data-variant`; `StatusBadge` carries `badge`; `OfferCard` and `ReportForm` carry `s-panel`. Outside `.studio` and `.dash` these do nothing, so the provider dashboard is untouched.
- **The landing page shows the real search form, not a mockup.** The supplied design system includes device mockups, but a mockup full of invented dashboard widgets would misrepresent the product. The hero frames the actual service and postcode form instead.
- **The landing page has no testimonials or FAQ.** There is no approved testimonial or FAQ copy, and inventing either would be dishonest.
- **Service tiles pick their text colour per background.** White fails WCAG AA on the brown, green, orange and red tiles, so those use ink. Blue, teal and purple keep white.
- **The landing page's hair braiding tile uses a deeper red.** On the brand red `#e91e4d`, ink reaches 4.28:1 and white 4.41:1, so neither clears the 4.5:1 that small text needs. The tile uses `#e2184a` with white, which reaches 4.71:1. The brand red token is unchanged, because it is still used for accents that do not carry text.
- **Scroll reveal is CSS only.** It uses `animation-timeline: view()` inside `@supports`, so there is no script mutating a React-rendered attribute and no hydration mismatch. It is disabled for reduced motion and in print.
- **The provider dashboard shows provider functionality only, and only approved providers can switch.** The provider-side “Find help” switch was removed from the header and mobile menu, so an approved provider returns to the customer side from `/account`, where the switch is already limited to approved accounts. The customer dashboard keeps the “Provide services” switch for an approved provider, while a plain customer sees only the “Offer your services” application invitation and an applicant sees the status link. The applicant-only “My jobs” entry was removed from the provider navigation for the same reason: a pending, rejected or suspended applicant is a customer and reaches the customer dashboard from `/account`, not from the provider chrome.
- **Sign-in lands on the role's dashboard, and honours a requested page only when the account can open it.** `landingPath` in `lib/next-path.ts` sends an admin to `/admin`, an approved provider to their saved dashboard (`/provide` by default) and everyone else to `/jobs`. `signInDestination` then applies the safe `next` value: an admin always returns to `/admin`, a customer without a provider application stays on `/jobs` except for `/provide/apply` (the intent step), and an applicant or approved provider may continue to `/provide`. This fixed the provider onboarding path: following "Offer your services" while signed out carried `next=/provide/apply` through registration, but sign-in dropped it and left the new applicant on the customer dashboard. The plain-customer dashboard entry is now labelled "Offer your services" as well; "Provide services" is only the switch an approved provider already has.

## Client review round — December 2026

Ten points came back from the client. These are the decisions taken to answer
them, and they are recorded here so the reasoning is not lost.

- **A failed read is not an empty result.** The data helpers used to return an
  empty array or a zero count whenever a query failed, so a broken database
  looked exactly like "there is nothing here". An admin was told "No users
  yet" on a database that was down, and a customer was told "No reviews yet"
  on a page whose reviews simply could not be read. Every read now returns a
  `LoadResult` (`lib/data/load-state.ts`): the data it managed to read, and the
  error that stopped it. Pages show a failed state instead of an empty one.
  `data` stays non-null so callers that do not care about the difference are
  unchanged.
- **"Verified" was a claim ROS cannot make.** Nothing was verified: no
  qualification checked, no insurance confirmed, no identity checked. The
  landing page said "Verified local providers" while the FAQ on the same page
  said "We do not guarantee qualifications, insurance, or checks". Every
  "Verified" is now "Reviewed by ROS" or "Application reviewed", and
  `lib/provider-approval.ts` holds the sentences that explain the difference
  between what ROS did and what the provider declared.
- **The customer dashboard holds customer actions only.** "Offer your services"
  sat in the customer navigation beside "Jobs I've posted" and "Find help",
  which made a call to action look like one of the customer's own jobs. It is
  gone from the navigation and lives on `/account` as "Want to offer services?
  Apply as a provider". The public site keeps it, because there it is what
  the page is for.
- **The header names the view.** An account that could use both dashboards
  showed one set of links or the other with nothing saying which. The header
  now carries a badge — Customer view, Provider view, Admin — and the switch
  goes **both ways**: "Switch to Find help" from the provider view, "Switch to
  Provide services" from the customer view, in the header, in the phone menu
  and on `/account`. The switch used to land a customer on `/search` while
  sign-in lands them on `/jobs`; it lands on `/jobs` now.
- **A review prompt is answered by its author.** The dashboards decided "have
  I reviewed this job?" from the reviews the account had *received*, so the
  prompt stayed on screen forever after the review had been given.
  `getReviewsByReviewer` asks the right question.
- **The admin overview separates "open now" from a period.** "Open now" is
  not a time window; it is the current state. It is a scope of its own beside
  "Last 7 days", "Last 30 days" and "Since launch", and the page says which
  it is showing. Counts carry their percentage, items carry their age, overdue
  items carry a flag, and every row opens the record it is about.
- **The audit trail is searchable, pageable and exportable.** It had a hard
  limit of 200 rows with no indication that there was more, no filters, no
  pagination, no export and no way to reach the record an entry described.
  It now has all four, the action labels cover every action the application
  writes, and the export carries the same words as the page.
- **The support address is a real mailbox or it is not shown.** The stored
  setting was `hello@example.com`. The code already refused to show a
  placeholder, and now the environment fallback is filtered the same way, so
  a placeholder cannot reappear through a platform setting. The stored value
  is `support@hireros.com`, set by `npm run hosted:support-email`.
- **A service-role key must never carry a `NEXT_PUBLIC_` prefix.** Next.js
  inlines those into the browser bundle, and a service-role key in the browser
  can read and change every row. The application reads `SUPABASE_SECRET_KEY`
  or `SUPABASE_SERVICE_ROLE_KEY` only; a key under any other name is ignored,
  and several parts of the app then quietly do nothing — the settings read,
  the audit write, the export log, the notification outbox.
- **The FAQ has a page of its own.** It existed as a section on the home page
  that nothing on the site linked to, so the only way to read those questions
  was to know they were there. `/faq` exists, the footer links it, and both
  pages read the same list from `lib/faq.ts`. The client's own wording, when
  it arrives, changes in that one file.
- **Grid and flex children must be allowed to shrink.** A grid child defaults
  to `min-width: auto`, so a wide table inside one pushed the whole page
  sideways and the reader got a horizontal scrollbar on a phone that came and
  went between pages. `.dash .grid > *` and friends now allow the shrink, so
  the table's own scroll container does its job.

## Dependencies cut from the approved spec

Three packages named in the approved spec are not installed. None of them is imported anywhere in the code, so each was dead weight and, in one case, carried advisories.

- **React Hook Form and `@hookform/resolvers` removed.** Forms use React 19's `useActionState` with a Server Action, which is the native path for server-driven forms and removes a second source of form state. The typed `ActionResult` shape already carries field-level errors, so a resolver library added nothing.
- **`@react-email/components` removed.** Email templates are built as HTML and text strings in `lib/emails/templates.ts`. The package was unused and pulled in four low-severity advisories through `html-to-text` and `deepmerge`. Templates live in one file, so switching to react-email later is a single-file change.
- **shadcn was not installed.** The core primitives are small, project-owned components in `components/ui/` styled with the design tokens. The generator would have added a second theme layer and a `components.json` contract for no gain on this surface area.
- **`npm audit --omit=dev` is clean.**

## Known gaps

- The project is its own git repository, but no remote has been added yet, so CI has not run.
- The hosted Supabase project has no schema applied, so the hosted dashboards and the live email send are unproven. The same flows have been run end to end against the local stack.
- Legal pages are clearly marked pilot copy. The client supplies approved legal text.
- Playwright 1.65 cannot run Firefox or WebKit on macOS 13 ARM. CI runs all three browsers; local runs use Chromium.
- The local Supabase stack and the RLS scratch database live under `~/.local/share/repairs-and-other-services/`. macOS purges the temporary folder in the background, which destroyed a running cluster once already.
