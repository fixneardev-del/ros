# Client review — December 2026 — implementation status

Ten points came back from the client review, plus a request to check the
navigation on a laptop and on a phone. This is what was changed, what was
verified, and what still needs the client.

| # | Review point | Status |
|---|---|---|
| 1 | Support email still `hello@example.com` | **Done** — replaced with `support@hireros.com`; a placeholder can no longer be shown or stored |
| 2 | "Offer your services" on the customer view | **Done** — removed from the customer navigation; it lives on `/account` |
| 3 | Role switching and active-view clarity | **Done** — the header names the view, and the switch goes both ways |
| 4 | "Approved provider" wording — declared vs verified | **Done** — "Verified" is gone; the page says what was reviewed and what was declared |
| 5 | Admin permissions demonstrated server-side, named admin, recovery | **Done** for enforcement and recovery; the named admin account is **left as it is** at the client's instruction |
| 6 | Review prompts and "no reviews yet" empty states | **Done** — the prompt now clears when the review is given, on both sides |
| 7 | Admin Overview actionability | **Done** — age, overdue flags, direct links, "Open now" against the periods, counts with percentages |
| 8 | Zero vs loading vs error states | **Done** — a failed read is now visibly different from a genuine zero |
| 9 | Audit log visibility and export | **Done** — filters, pagination, direct links, and the trail itself exports |
| 10 | FAQ missing | **Partly done** — the FAQ has a page and a footer link; the exact wording still needs her document |
| 11 | Navigation scrollbar and mobile readability | **Done** — the horizontal scrollbar is gone and every page was checked at 390px |

## 1 — Support email

The stored setting was `hello@example.com` and the live footer was showing the
admin notification mailbox instead.

- `site_settings.support_email` is now `support@hireros.com`, set by
  `npm run hosted:support-email -- support@hireros.com --yes`. The script
  refuses a placeholder address, so it cannot be put back by mistake.
- The code already refused to show a placeholder. The environment fallback now
  gets the same treatment, so `SUPPORT_EMAIL=hello@example.com` in the
  platform settings cannot put the placeholder back on the footer.
- **Still needed:** set `SUPPORT_EMAIL=support@hireros.com` in Vercel, and
  confirm that somebody reads that mailbox.

## 2 — "Offer your services" on the customer view

It was a navigation item on the customer dashboard, sitting beside "Jobs I've
posted" and "Find help", which made a call to action look like one of the
customer's own jobs.

- The customer navigation is now **Jobs I've posted** and **Find help**.
- The invitation lives on `/account` as **Want to offer services? Apply as a
  provider**, and an applicant sees **Provider application** with the status.
- The public site keeps "Offer your services", because there it is what the
  page is for.

## 3 — Role switching and active-view clarity

- The header carries a badge beside the logo naming the view: **Customer
  view**, **Provider view**, **Admin**. `/account` says the same in words —
  "You are viewing: the customer dashboard".
- The switch goes **both ways** now: **Switch to Find help** from the provider
  view, **Switch to Provide services** from the customer view, in the header,
  in the phone menu and on `/account`. It used to appear only in the customer
  view, so leaving the provider side meant finding the account page first.
- The switch now lands a customer on `/jobs`, the same place sign-in lands
  them. It used to land on `/search`.

## 4 — "Approved provider" wording

The landing page said **Verified local providers** while the FAQ on the same
page said *"We do not guarantee qualifications, insurance, or checks unless a
profile says so."* Nothing was verified: no qualification was checked, no
insurance confirmed, no identity checked.

- Every "Verified" is now **Application reviewed** or **Reviewed by ROS**.
- The trust section says what review covers and what the provider declares.
- The public provider profile keeps its "What ROS checked" panel and adds a
  **Reviewed by ROS** date beside a **Declared by the provider** date, so the
  two are never confused.
- `lib/provider-approval.ts` holds the sentences, so the wording cannot drift
  apart again.

## 5 — Admin permissions

Enforcement was already layered — proxy, layout, page, action, export route
and row level security. What was missing was proof and a recovery process.

- `tests/e2e/admin-access.spec.ts` asserts it: an anonymous visitor is sent
  to sign in; a signed-in customer gets a **403 status** on all sixteen admin
  pages; the export route refuses a customer and an anonymous visitor and
  sends no rows; the admin gets the admin area and a working export; the
  audit trail exports; and an admin session cannot be carried into another
  account.
- `docs/admin-guide.md` has the recovery process: the SQL to promote a named
  admin, the SQL to restore the role if you are locked out, what to do about
  a forgotten password, and why there should be two admins.
- **The named admin account was left as it is**, at the client's instruction.
  The account in use is `admin@example.com` ("Admin Person"), a demo persona.
  Promoting a real person's account is one SQL statement away and is described
  in the admin guide.

## 6 — Review prompts and empty states

**There was a bug.** Both dashboards decided "have I reviewed this job?" from
the reviews the account had *received*, so the "Leave a review" prompt stayed
on screen for ever after the review had been given.

- `getReviewsByReviewer` asks the right question — the author of the review.
  Verified both ways: the prompt appears for a completed job that has not
  been reviewed and disappears for one that has.
- "No reviews yet" now says why: reviews exist because a job was completed.
  The provider profile, the job page and the two dashboards each say it in
  their own words.
- A failed read no longer reads as "no reviews yet".
- The list says "Showing the 20 most recent of 47 reviews" when the count and
  the list differ.

## 7 — Admin Overview actionability

- **Age** on every item: "4d waiting", "Submitted 4 days ago", "Raised 3 days
  ago".
- **Overdue flags** on every item, and **overdue counts** on the cards:
  "1 overdue — 25% of providers".
- **Direct links**: a job opens the job, a report opens the record it is
  about, an application opens the review page. A title search was the old
  link, and a title is not a key.
- **"Open now" against a period**: the scope switch has **Open now**, **Last 7
  days**, **Last 30 days** and **Since launch**. "Open now" is not a time
  window, and the page says which it is showing.
- **Counts with percentages**: "75% of provider applications", "33% of all
  jobs", "50% of all reports".

## 8 — Zero, loading and error states

The data helpers returned an empty array or a zero count whenever a query
failed, so a broken database looked exactly like "there is nothing here". An
admin was told "No users yet" on a database that was down.

- Every read now returns a `LoadResult`: the data, and the error that stopped
  it. Pages show a failed state instead of an empty one, and the wording
  never says "nothing here" when the truth is "nothing could be read".
- A failed job read no longer renders a 404. A missing job is a 404; a failed
  read is a failed page.
- A shared `ErrorState` and `Skeleton` replaced about fifteen hand-written
  skeleton blocks.

## 9 — Audit log

- **Filters**: search, action, who, and since a date. The action list is the
  actions actually present in the trail, each with a readable label.
- **Pagination**: 50 a page, with the total and the range on screen. It used
  to stop at 200 rows with nothing to say there was more.
- **Direct links**: each row opens the record it describes.
- **Relative and absolute time**: "2 days ago" over "17 Dec 2026, 12:45".
- **Export**: **Export this view as CSV** exports the trail itself, with the
  filters carried over, and says who, when, what, and the value before and
  after. The download is recorded in the table below it.
- Every action the application writes now has a written label; before, four
  did.

## 10 — FAQ

- The FAQ has a page of its own at `/faq`, linked from the footer. It was a
  section on the home page that nothing on the site linked to.
- Both read the same list from `lib/faq.ts`, so the wording changes in one
  place.
- **Still needed:** her document. The exact questions and wording she wants
  are not known; the current list is what the site says today plus three new
  questions (what "approved" means, using both dashboards, and how to get in
  touch). Send the section and it is a single-file change.

## 11 — Navigation scrollbar and mobile readability

- **The horizontal scrollbar is gone.** A grid or flex child defaults to
  `min-width: auto`, so a wide table inside one pushed the whole page
  sideways. The child can now shrink, so the table's own scroll container
  does its job.
- Every page was measured at 390px: the landing page, the FAQ, the search
  page, the account page, both dashboards and all sixteen admin pages. None
  overflows.
- Checked by hand at 1440px and at 390px: the landing page, the customer
  dashboard, the provider dashboard, the phone menu, the admin overview and
  the audit log.
- The admin scope pills had **no active state** — the class they used was
  never defined in the stylesheet, and the stylesheet matched a different
  `aria-current` value. Fixed, so "Open now" is visibly the one selected.

## One more thing that was found and fixed

The **contact guard** rejected any job, review or offer whose text held a long
run of digits, because it was looking for a phone number with a loose pattern.
An order number, a reference and a timestamp all look like a phone number to
that pattern, so a real job could be refused for a reason the customer could
not understand and could not fix. The pattern now matches the shapes people
write phone numbers in — a country code, a leading zero, or groups of digits
— and not a bare run of digits. This had broken part of the end-to-end suite
since the guard was added; the suite is green again.

## Verification

- `npm run typecheck` — clean.
- `npm run lint` — clean.
- `npm run test:unit` — 296 tests, all passing, plus the new contact-guard
  tests.
- `npm run test:e2e` — the whole suite, run against a production build and a
  real local database.
- The admin pages, the audit log, both dashboards and the phone menu were
  checked in a browser at 1440px and 390px, with screenshots.

## Still needed from the client

1. The FAQ section from her document, so the questions and the wording are
   hers.
2. Confirmation that `support@hireros.com` is monitored, and the same value
   set as `SUPPORT_EMAIL` in Vercel.
3. A decision on the named admin account. The one in use is a demo persona.
   Promoting a real account is one SQL statement, described in the admin
   guide.
