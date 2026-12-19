# Repairs and Other Services — User Guide

**How to use the marketplace, step by step, for every role.**

This guide covers the whole product: what a visitor can do, how a customer posts a
job and accepts an offer, how a provider applies and sends offers, and how the
admin reviews, moderates and controls the pilot.

| | |
|---|---|
| Product | Repairs and Other Services — a local services marketplace for Glasgow's West End |
| Audience | Customers, providers, the site owner/admin, and anyone preparing a demo or a test |
| Scope | Everything in the shipped pilot. Payments, commission, chat, SMS, maps, bookings, reviews and subscriptions are **not** part of the product. |
| Related documents | `docs/admin-guide.md` (admin tasks in depth), `docs/local-development.md` (running it locally), `docs/manual-test-script.md` (acceptance run) |

---

<!-- contents:start -->
<!-- Generated. Page numbers come from the PDF outline tree and are
     refreshed by scripts/pdf-build.py whenever this file changes. -->

## Contents

| Section | Page |
|---|---|
| 1. The five roles at a glance | 6 |
| — How an account turns into a role | 7 |
| — Which dashboard you are in | 7 |
| — Dashboard guards | 7 |
| 2. How the marketplace works | 8 |
| — The full lifecycle | 8 |
| — The three steps the site promises | 8 |
| — The one rule that governs everything | 9 |
| 3. Accounts and signing in | 9 |
| — Creating an account | 9 |
| — Signing in | 9 |
| — Where you land after signing in | 10 |
| — Every signed-in page has | 10 |
| — Resetting your password | 10 |
| 4. Role 1 — Visitor: finding help | 11 |
| — 4.1 The landing page (/) | 11 |
| — 4.2 Searching (/search) | 11 |
| — 4.3 A public provider profile (/providers/{id}) | 13 |
| — 4.4 Legal and contact pages | 13 |
| 5. Role 2 — Customer: posting a job and taking it forward | 14 |
| — 5.1 Post a job (/post-job) | 14 |
| — 5.2 My jobs (/jobs) | 16 |
| — 5.3 The job page (/jobs/{id}) | 16 |
| — 5.4 Reviewing and accepting offers | 17 |
| — 5.5 Contact release — the moment that matters | 18 |
| — 5.6 Finishing the job | 18 |
| — 5.7 My account (/account) | 18 |
| — 5.8 Notifications and email settings (/account/notifications) | 19 |
| — 5.9 The customer's notification vocabulary | 20 |
| 6. Role 3 — Provider: applying, matching jobs and sending offers | 21 |
| — 6.1 Applying (/provide/apply) | 21 |
| — 6.2 The provider dashboard (/provide) | 23 |
| — 6.3 Matching jobs (/provide/jobs) | 25 |
| — 6.4 Making an offer (/jobs/{id}) | 26 |
| — 6.5 My offers (/provide/offers) | 27 |
| — 6.6 After the customer accepts | 28 |
| — 6.7 Switching dashboards | 28 |
| 7. Role 4 — Admin: running the pilot | 29 |
| — 7.1 Overview (/admin) | 29 |
| — 7.2 Providers (/admin/providers) | 30 |
| — 7.3 Reviewing a provider (/admin/providers/{id}) | 31 |
| — 7.4 Jobs (/admin/jobs) | 32 |
| — 7.5 Offers (/admin/offers) | 33 |
| — 7.6 Categories (/admin/categories) | 33 |
| — 7.7 Pilot area (/admin/pilot-area) | 34 |
| — 7.8 Users (/admin/users) | 35 |
| — 7.9 Reports (/admin/reports) | 36 |
| — 7.10 Analytics (/admin/analytics) | 36 |
| — 7.11 CSV exports | 37 |
| — 7.12 Going live — the checklist | 37 |
| 8. The rules that apply everywhere | 38 |
| — Who can open what | 38 |
| — Contact release | 38 |
| — Statuses are never colour-only | 39 |
| — Notifications have two channels | 39 |
| — Money | 39 |
| — Coverage is by district, not distance | 39 |
| — Every notification links somewhere | 39 |
| 9. Status and badge glossary | 40 |
| — Job status | 40 |
| — Offer status | 40 |
| — Provider status | 41 |
| — Report status | 41 |
| — Timeframes | 41 |
| 10. Troubleshooting | 41 |
| Appendix A — URL map | 43 |
| — Public | 43 |
| — Authentication | 43 |
| — Customer | 43 |
| — Provider | 44 |
| — Admin | 44 |
| — API | 44 |
| Appendix B — Known gaps and rough edges | 45 |

<!-- contents:end -->

## 1. The five roles at a glance

There are five ways to use the site. Which one you get is decided by your
account, not by the URL you type.

| Role | Who | What they can do | Where they work |
|---|---|---|---|
| **Visitor** (not signed in) | Anyone browsing | Search for approved providers, read public profiles, read the legal pages, join the waitlist, contact the site | `/`, `/search`, `/providers/{id}`, `/contact`, `/privacy`, `/terms`, `/cookies` |
| **Customer** | Residents and students who need work doing | Post jobs, add photos, compare offers, accept one offer, release contact details, mark jobs complete, manage the account | `/jobs`, `/post-job`, `/account` |
| **Provider (pending)** | Someone who has applied but is not yet approved | Everything a customer can do, **plus** a provider application status. Cannot browse matching jobs or send offers | `/account` (application status shown) |
| **Provider (approved)** | Individuals, sole traders and businesses | Maintain a profile, photos, services and areas; browse matching jobs; send, edit and withdraw offers | `/provide`, `/provide/jobs`, `/provide/offers` |
| **Admin** | The site owner running the pilot | Approve, reject, suspend and remove providers; moderate jobs and offers; manage categories, districts, users and reports; read analytics; export CSV | `/admin` and everything under it |

### How an account turns into a role

1. Every new account starts as a **customer**. A database trigger creates the
   customer profile automatically the moment the account is made.
2. A customer who applies at `/provide/apply` becomes an **applicant**. Their
   customer dashboard keeps working, and they can open `/provide` to see where
   the application stands and to change what they sent. The provider tools —
   matching jobs and offers — stay locked until the admin approves them.
3. When an admin approves the application, the account becomes an **approved
   provider**. It can now hold both roles.
4. An approved provider can be in either dashboard. The switch is in the
   header of both, on the phone menu of both, and on `/account`: **Switch to
   Find help** from the provider view, **Switch to Provide services** from the
   customer view. The saved choice decides where sign-in lands and which
   navigation a shared page shows. Only an approved provider is offered
   either switch.
5. One account is promoted to **admin** by the site owner. Admins have their own
   area and never see the customer/provider dashboard switcher.

### Which dashboard you are in

Two rules decide everything:

- **What you may open is decided by your provider application, not by which
  dashboard you last looked at.** Approval is what opens the provider
  dashboard; an application that has not been approved does not.
- **The navigation always belongs to the page you are on.** A customer page
  shows customer links. A provider page shows provider links. A page both
  sides open — a job, your account — follows whichever dashboard you are
  currently working in.

Every navigation entry leads somewhere you can actually open. There are no
dead links: a provider who is not approved yet is never offered "Matching
jobs" or "My offers", and an applicant is sent to their application rather
than to a page that would bounce them.

### Dashboard guards

The site redirects you rather than showing an empty page:

- A **customer who has never applied** who opens `/provide` is sent to
  `/jobs`. They have not said they want to offer services.
- An **applicant** who opens `/provide/jobs` or `/provide/offers` is sent to
  `/provide`, where the application and its status are.
- An **admin** who opens `/jobs`, `/post-job` or `/provide` is sent to
  `/admin`.
- A **signed-in non-admin** who opens `/admin` gets a real **403** page ("This
  area is for the site owner."). The check runs in the middleware before the
  page renders, so the status code is genuinely 403.
- An **anonymous visitor** who opens any protected page is sent to
  `/login?next=...` and returned to where they were going after signing in.

---

## 2. How the marketplace works

### The full lifecycle

```
        CUSTOMER                     PROVIDER                    ADMIN
            │                            │                         │
   1. Register ──────► search / post a job                         │
            │                            │                         │
   2. Post a job ──────────────────────► matching jobs list       │
            │                            │                         │
   3. Receive offers ◄────────────────── make an offer             │
            │                            │                         │
   4. Accept ONE offer ─────────────────► job closes,              │
            │                            │  contact released       │
            │                            │                         │
   5. Arrange work directly (no payments on site)                  │
            │                            │                         │
   6. Mark completed ◄──────────────────► mark completed            │
                                                                     │
   7. Admin approves the provider application ◄─── review queue ◄───┘
```

### The three steps the site promises

The landing page tells customers the marketplace works in three steps:

1. **Tell us what you need.** Pick a service, add a short description and your
   postcode. Only the district is shown to providers.
2. **Compare local offers.** Approved providers who cover your area and that
   service send you an offer with a price and a timeframe.
3. **Choose and arrange.** Accept one offer to close the job and release
   contact details. You agree the work and pay directly.

### The one rule that governs everything

> **Full postcode, email address and phone number are released only after a
> customer accepts an offer.** Until then, providers see the postcode
> **district** only (for example `G12`), never the full postcode.

This is enforced in three places, not just the interface:

- Server Actions check who is asking before they return anything.
- Postgres Row Level Security stops a client reading the data directly.
- A dedicated database function releases contact details, and it only releases
  them to the two people involved in that specific job.

---

## 3. Accounts and signing in

### Creating an account

Go to `/register` (the **Create account** button in the header).

| Field | Rule |
|---|---|
| **Your name** | 2–80 characters |
| **Email** | Valid email address, up to 254 characters |
| **Password** | **At least 10 characters** (max 200) |
| **I agree to the terms and privacy notice** | Must be ticked |

There is also a **Continue with Google** button. On the registration page you
must tick the terms checkbox first — the app shows "Accept the terms and
privacy notice before continuing with Google." and focuses the box rather than
starting the OAuth flow. On the login page the button carries the note "By
continuing, you agree to our terms and privacy notice.".

Rate limit: 5 sign-up attempts per email per 15 minutes. After that you see
"Too many attempts. Wait a few minutes and try again."

### Signing in

Go to `/login`.

- **Email** and **Password** (no minimum length hint on the login form).
- If the email is not confirmed you get: "Confirm your email address first.
  Check your inbox for the link we sent."
- If the details are wrong: "Email or password is incorrect." — the message
  never reveals which half was wrong.
- Rate limit: 8 sign-in attempts per email per 15 minutes.

### Where you land after signing in

| Account | Destination |
|---|---|
| Admin | `/admin` |
| Approved provider with the provider dashboard active | `/provide` |
| Everyone else (customers, pending applicants) | `/jobs` |

A "next" link is honoured for the reset-password flow, but otherwise the
role-based landing page wins — you cannot use a crafted link to land on
somebody else's dashboard.

### Every signed-in page has

- A **bell icon** showing the number of unread notifications (capped at `99+`).
- An **avatar** linking to `/account`.
- A **Sign out** button.

### Resetting your password

**Forgot your password?** on the login page takes you to `/forgot-password`.
Enter your email and press **Send reset link**.

The reset email contains a link **and** a 6-digit code. Two routes exist:

- **Via the link** → `/reset-password` asks for a new password and a
  confirmation, then signs you in.
- **Via the code** → `/reset-password` asks for your email and the 6-digit
  code, then shows the new-password form.

The success message is deliberately identical whether or not the address
exists: "If an account uses that email, we have sent a reset link. If the
email includes a 6-digit code, you can use it if the link expires." Rate
limit: 5 requests per email per 15 minutes.

---

## 4. Role 1 — Visitor: finding help

No account needed for this.

### 4.1 The landing page (`/`)

The landing page is the shop window. It contains, in order:

**Hero**
- Headline: "Repairs and Other Services"
- Sub: "One place to find local help with repairs and everyday services."
- Buttons: **Find local help**, **Post a job**, **Offer your services**
- Three proof points: "Provider applications are reviewed before profiles go
  live.", "Contact details stay private", "No payments taken here"
- A search ticket on the right: a **service dropdown** and a **postcode field**,
  plus a "Post a job instead" link.

**"What people ask for"** — seven service tiles. Each one links straight to
`/search?service={slug}`, so clicking "Furniture repair" searches that service.
If the database has no categories the section says: "The service list is being
set up. Browse the search page to see what is live."

**"How it works"** — the three numbered steps above.

**Provider band** — "Have a skill to offer?" with the button **Start an
application** and the note "We aim to review completed applications within 24
hours."

**Privacy + waitlist** — explains what providers can see, lists the live
districts as chips, and offers a waitlist sign-up (email + postcode).

### 4.2 Searching (`/search`)

The public directory. It is a plain GET form, so it works without JavaScript.

**The search form has three fields:**

| Field | Required | Notes |
|---|---|---|
| **What do you need help with?** | Yes | Grouped by top-level category, e.g. *Household repairs* → *Flat-pack assembly*, *Small home fixes* |
| **Postcode** | Yes | Placeholder "Enter your postcode", hint "For example G12 8QQ" |
| **Provider name or keyword** | No | Max 80 characters. Matches provider name, bio or price note |

Buttons: **Find local help**, and a **Post a job instead** link.

**There are five distinct result states.**

**a) Nothing entered yet.** You get a "Start a search" panel on the left and a
"Browse by service" grid on the right — every category as a link that carries
your postcode forward.

**b) Invalid postcode.**
> **That postcode does not look right**
> Enter a Glasgow postcode like G12 8QQ. We use the district only.

**c) Valid postcode, outside the pilot.**
> **We are not in {district} yet.** We are starting in Glasgow's West End and
> selected university communities. Leave your email and we will let you know
> when we arrive.

You get a **Join the waitlist** panel with the postcode pre-filled. Fields:
**Email** and **Postcode**. Button: **Tell me when you arrive**. Success:
"Thanks. We will email you when we reach your area." A duplicate sign-up says
"You have already asked to be notified. We will be in touch."

**d) Unknown or deactivated service.**
> **That service is not available**
> Choose a service from the list. The client can rename or deactivate
> categories in the admin area.

**e) Results.** The heading reads "{Category} in {district}" and the count line
reads "{n} approved provider(s)". Each result card shows a photo (or the
provider's initials), their name, the service, the districts they cover, and
their price note (or "Quote on inspection"). The whole card links to the
profile.

There is **no pagination** — every match is shown on one page.

**Empty results** say either "No providers match that keyword" or "No approved
providers here yet", and offer two buttons: **Post a job** and **Offer your
services**.

### 4.3 A public provider profile (`/providers/{id}`)

Reached from a search result.

- Name, optional business name, type badge (Individual / Sole trader /
  Business) and an **Approved provider** badge.
- Price note, or "Quote on inspection".
- Main photo (the first one they uploaded) plus a thumbnail strip.
- **About the work** (their bio), **Services**, **Pilot areas**.
- Aside: **Ask {name} for a job** with a **Post a job** button; a **Checks
  completed** panel; the "Providers are independent" notice; and a
  "Contact stays private" note.

Non-approved providers return a 404 to the public. The owner and admins can
still see them in **Preview mode**.

**Reporting a provider:** scroll to the bottom, open **Report this provider**,
describe the problem in the **What is wrong?** box (10–500 characters) and
press **Send report**. Success: "Thank you. An admin will review this."

### 4.4 Legal and contact pages

| Page | What it covers |
|---|---|
| `/privacy` | Who we are, what we collect, why, who can see what, processors (Supabase, Resend, Vercel), retention, your rights, cookies |
| `/terms` | What the service is, accounts, posting jobs, offers and acceptance, provider obligations, prohibited content, payments, liability, Scottish law |
| `/cookies` | Essential session cookies from Supabase, analytics, how to manage cookies |
| `/faq` | The questions people ask before they start: what ROS is, whether posting is free, how providers are reviewed, which areas are covered, what happens after a job is posted, reviews and complaints, accounts, becoming a provider, what "approved" means, using both dashboards, and how to get in touch |
| `/contact` | A message form (name, email, subject, message) and the support email address |

The same questions appear in a section on the home page. Both read from
`lib/faq.ts`, so the wording only has to be changed in one place. The FAQ is
linked from the footer, so it is reachable without knowing the home page has
it.

All three legal pages carry a "Pilot copy" notice saying they are working
drafts to be replaced with the approved text before public launch.

---

## 5. Role 2 — Customer: posting a job and taking it forward

Sign in first. Every customer page lives under the dashboard shell.

**Dashboard navigation:** `My jobs` · `Find help` · one provider entry ·
**Post a job** button · bell · avatar · sign out.

The provider entry depends on where you are:

| You are | The entry shows | It leads to |
|---|---|---|
| A customer who has never applied | nothing in the navigation; **Want to offer services? Apply as a provider** on `/account` | `/provide/apply`, the application wizard |
| An applicant (pending, rejected or suspended) | **Provider application** | `/provide`, where the application and its status are |
| An approved provider, in the customer view | **Switch to Provide services** (a switch) | `/provide`, the provider dashboard |

The customer navigation holds customer things only — **Jobs I've posted** and
**Find help**. A call to offer services is not one of the customer's own
actions, so it is not in the navigation with them; it is on the account page,
where the customer's own settings live. The provider dashboard's navigation —
Matching jobs, My offers, My profile — is never shown on a customer page, and
never shown to an account that has not been approved.

Beside the logo, the header names the view you are looking at: **Customer
view**, **Provider view** or **Admin**. `/account` says the same thing in
words, so "which am I looking at" is answered without reading the links.

### 5.1 Post a job (`/post-job`)

Left column: "New request" / **Post a job** / "Describe what you need. Approved
providers who cover your area and service can send an offer. Your full postcode
is visible only to you and the admin."

**The form:**

| # | Field | Rules |
|---|---|---|
| 1 | **What do you need?** | A service from the list. Only active categories are offered. |
| 2 | **Job title** | 5–100 characters. Hint: "A short summary, like 'Fix a wobbly dining chair'." |
| 3 | **Describe the job** | 20–2000 characters. Hint: "Include size, materials, access and anything a provider should know." |
| 4 | **Postcode** | 5–10 characters. Must be a real UK postcode **inside an enabled pilot district**. |
| 5 | **When do you need it?** | **Today** · **This week** · **Next 2 weeks** · **Flexible** (default) |
| 6 | **Add photos** | Optional, up to **4**. JPG, PNG or WebP, 5 MB each. |

Button: **Post job** (shows "Posting job" while it works).

**Right sidebar:**
- A **Pilot area** notice: "We are starting in G12, G11, G3 and G4. If your
  postcode is outside these districts, post the job and we will keep you
  informed as the pilot grows."
- A **What happens next** card:
  1. Your job appears to matching approved providers.
  2. They can send an offer with a message and indicative price.
  3. You accept one offer. Other offers are declined.
  4. Contact details are released and you arrange the work.
- **Signed in as {email}** with a link to **My jobs**.

**Postcode errors you may see:**
- "Enter a Glasgow postcode like G12 8QQ." — not a valid postcode.
- "We're not in {district} yet. We're starting in Glasgow's West End and
  selected university communities." — valid postcode, outside the pilot.

**What happens next, automatically:**
1. The job is created with status **Open** and matching providers are notified
   in-app ("New job in your area").
2. You get an email: **"Your job is posted"** — "Thanks, {name}. Your job
   '{title}' is live." with a **View your job** button.
3. The admin gets an email: **"New job posted"**.
4. You are taken to the job page.

### 5.2 My jobs (`/jobs`)

Heading **My jobs** with the sub "Jobs you have posted, with their status and
offers."

**Search box** — searches your own jobs by title, service or postcode (max 80
characters). When a query is active you get "{n} job(s) for '{query}'" and a
**Clear search** link.

**Three KPI tiles** (counted across *all* your jobs, not just the filtered
view):

| Tile | Meaning |
|---|---|
| **Open jobs** | Jobs that are open or receiving offers |
| **Offers received** | Total offers sent to you |
| **Closed jobs** | Jobs that are closed |

**Each job card** shows the status badge, a service chip, the title (linked),
the **postcode district** (never the full postcode), the timeframe, the number
of offers, and an **Open job** button. A closed job that you cancelled also
carries a **Cancelled** chip; a completed job carries a **Completed** chip.

**Empty states:** "No jobs yet" with a **Post a job** button, or "No jobs match
your search".

### 5.3 The job page (`/jobs/{id}`)

This page is shared between the customer, an admin and a provider who has a
claim on the job. Everyone else sees "This job is not available to you."

**Top to bottom:**
- Back link: **Back to my jobs**.
- **Job request** kicker, status badge, category chip, "Posted {date}".
- The job title.
- Meta row: location (your **full postcode** — you are the owner), timeframe,
  offer count.
- **Photos** in a grid. While the job is still open you can **Remove photo**
  from any of them (it asks "Remove this photo from the job?" first).
- **What needs doing** — the description.
- The **contact details** block (only after acceptance — see below).
- The **Offers** section.

**Sidebar:**
- **Job summary**: Status, Area, Timeframe, Posted, Offers.
- **Edit job details** — a disclosure available only while the job is open with
  no accepted offer. Editable: job title, description, timeframe. **Postcode
  and photos cannot be edited here.** Button: **Save changes**.
- **Close job** — available while the job is open or receiving offers. Asks
  "Close this job? Providers will no longer be able to send offers."
- **Mark job completed** — available once the job is closed **and** an offer
  was accepted. Asks "Mark this job as completed? This tells the other party
  the work is finished."
- **Contact stays private** — "Full postcode, email and phone are released only
  after an offer is accepted."
- A note: "Agree the work, price and timing directly with the provider. We do
  not take payments or commission."
- **Job reference** — the first 8 characters of the job id, for support.

### 5.4 Reviewing and accepting offers

The **Offers** section appears on the job page. It says: "Accept one offer to
close the job and release contact details. Other offers are declined
automatically."

Each offer card shows the provider's name (linked to their profile), their
type, the districts they cover, the price ("£45", "£45.50" or "Quote on
inspection"), their message and their timeframe.

**While an offer is "Sent"** you get two buttons:

| Button | Confirmation | Result |
|---|---|---|
| **Accept offer** | "Accept this offer? The job will close and all other offers will be declined." | Offer becomes **Accepted**, every other offer is auto-declined, the job closes, contact details appear for both parties. Message: "Offer accepted. Contact details are now visible." |
| **Decline** | "Decline this offer?" | Offer becomes **Declined**. The provider is notified in-app and by email. |

Offers are listed in this order: Sent → Accepted → Declined → Withdrawn.

**No offers yet?** "Matching approved providers can see this job and send an
offer. You can close the job if you no longer need help."

### 5.5 Contact release — the moment that matters

Once you accept an offer, a green panel appears on the job page:

> **You can now contact each other directly**
> The offer was accepted. Arrange the work between yourselves.

It lists, for both parties: **Customer:** name, a `mailto:` email link and —
if the customer set one — a `tel:` phone link. The same panel appears for the
provider you chose.

Before this moment, no provider has ever seen your email address, your phone
number or your full postcode.

### 5.6 Finishing the job

Either you or the provider you chose can press **Mark job completed**. After
that the job card shows a **Completed {date}** chip and a "Work completed" card
reads "Marked completed on {date}. Contact details stay available on this
page." The other party gets the notification "Job marked completed" and an
email of the same name.

### 5.7 My account (`/account`)

Heading **My account** with the intro "Keep your contact details up to date so
a provider can reach you after you accept an offer."

**Profile card** — your initials, name, email address and a **Customer** chip.

**Your details card** — copy: "Your name is shown to the other party after an
offer is accepted."

| Field | Editable | Rules |
|---|---|---|
| **Your name** | **No** | Locked at sign-in. "Set when you signed in. Ask an administrator if it needs changing." |
| **Phone** | Yes | Max 30 characters. "Optional. Only shared after you accept an offer." |

Button: **Save details**.

**Password card** — copy: "Choose a new password if you need to. You will stay
signed in."

| Field | Rules |
|---|---|
| **New password** | At least 10 characters (max 200) |
| **Confirm new password** | Must match. Error: "The passwords do not match." |

There is **no current-password field** — you are already signed in. Button:
**Update password**. The session survives the change.

**Sign out** section — "Sign out on this device. You can log back in at any
time."

**Sidebar — Your dashboards:** says "You are viewing: the customer dashboard"
(or the provider dashboard, or the admin area) and links to **Customer
dashboard** (`/jobs`), **Post a job**, and **Notifications and email
settings**. If you have applied as a provider, the sidebar also shows
**Provider dashboard** or **Provider application** (a link to `/provide`) and
the line **Provider application: {pending / approved / rejected / suspended}**.
If you have never applied, it shows **Want to offer services? Apply as a
provider**, which is the way in. If both dashboards are available you get the
switch button.

Every one of those links lands on a page you can open. Nothing here bounces
you back to the dashboard you came from.

**Privacy card** — "We show your postcode district to matching providers. Your
full postcode, email and phone are released only after you accept an offer."

### 5.8 Notifications and email settings (`/account/notifications`)

Heading **Notifications** with "Offers, job updates and account decisions stay
here." A count line reads "{n} unread notifications." or "You are all caught
up." Button: **Mark all as read** (only shown when something is unread).

**Each notification** shows an icon (message bubble for offers, briefcase for
jobs, shield for provider decisions, bell otherwise), a title, a **New** pill
if unread, the body, a timestamp in UK format ("4 Dec 2026, 14:32"), an
**Open** link to the job or account page it refers to, and a **Mark as read**
button.

**Empty state:** "No notifications yet" — "When a provider sends an offer, or a
job changes, you will see it here."

**Email settings card** — copy: "Choose which optional emails you receive.
Account, security and moderation email is always sent."

| Toggle | Description |
|---|---|
| **Email updates** | "Send me optional marketplace updates by email. Sign-in, moderation and security email is always sent." |
| **Job updates** | "Email me when a job I offered on is marked completed. Cancellations are always sent." |
| **Offer updates** | "Email me when an offer is not chosen. An accepted offer is always sent." |

Button: **Save notification settings**.

**In-app notifications are always on** — "The bell in the header shows unread
items. Open a notification to see the job or account page it refers to."

### 5.9 The customer's notification vocabulary

| Type | Title | Body |
|---|---|---|
| `offer.received` | New offer received | "A provider has submitted an offer for '{title}'. Log in to review the details." |
| `offer.accepted` (sent to the provider) | Your offer was accepted | "Your offer for '{title}' was accepted. Open the job to see the customer's contact details." |
| `offer.rejected` | Offer not chosen | "The customer chose another offer for '{title}'." |
| `job.cancelled` | Job cancelled | "The customer cancelled '{title}'." |
| `job.completed` | Job marked completed | "The {provider/customer} marked '{title}' as completed." |
| `job.removed` | Job removed | "Your job '{title}' was removed by an administrator. Reason: {reason}" |
| `job.new` (to providers) | New job in your area | "A new job matching your services is available: '{title}'." |

---

## 6. Role 3 — Provider: applying, matching jobs and sending offers

### 6.1 Applying (`/provide/apply`)

This page is in the **public site shell**, not the provider dashboard — it is
reachable from the header ("Offer your services") on the public site, from the
landing page, and from **Want to offer services? Apply as a provider** on
`/account`. It is not in the customer dashboard navigation: a customer
dashboard holds customer actions only.

You must be signed in. If you are not, you are sent to
`/login?next=%2Fprovide%2Fapply`. If you already have a provider profile you
are sent to `/account` instead of seeing the form again. Admins are sent to
`/admin`.

**Page copy:** "Provider application" / **Offer your services** / "Tell us about
your work, choose the services and pilot areas you cover, and add photos. An
admin reviews every application before it appears in search."

**Right-hand panels:**
- **"We are starting in G12, G11, G3 and G4. You must cover at least one enabled
  pilot area."**
- **What we check** — your profile, photos and chosen services; at least one
  photo of your work; extra evidence for categories marked as needing checks.
- **Independent providers** — "Providers are independent. We do not guarantee
  qualifications, insurance or checks unless a profile says so. You agree the
  work and price directly with the customer."

**The wizard is four steps.** Progress is shown as "Step {n} of 4: {step name}".
All fields stay in one form, so nothing is lost when you move between steps.

**Step 1 — About you**

| Field | Rules | Hint |
|---|---|---|
| **I am a** | Individual / Sole trader / Business | — |
| **Name customers will see** | 2–80 characters | "Use the name you want on your public profile." |
| **Business name** | Optional, max 120 | "Optional. Leave blank if you work under your own name." |
| **About your work** | 40–1500 characters | "Tell customers what you repair or make, your experience and how you work." |
| **Price note** | Optional, max 80 | "Optional, for example 'From £20' or 'Quote on inspection'." |

**Step 2 — Your services**
- **Which services do you offer?** — "Choose at least one. You can change these
  later." Checkboxes grouped by top-level category; you may tick a parent or
  any of its children. Maximum 12 services.
- **Which pilot areas do you cover?** — "Choose at least one area. We are
  starting with these districts." Each option reads "G12 — Hillhead, Dowanhill,
  Hyndland, …". Maximum 12 areas.

**Step 3 — Photos**
- "Add 1 to 6 photos. They help customers understand what you do."
- **JPG, PNG or WebP. Up to 5 MB each.** More than six → "Choose up to 6
  photos." Wrong type → "Add a JPG, PNG or WebP photo." Too big → "That photo
  is over 5 MB. Choose a smaller photo or resize it."
- **Your first photo becomes the public profile hero image.**

**Step 4 — Review**
- "An admin will review your application. We usually reply within 2 working
  days."
- A confirmation box: "By sending this application you confirm the details are
  accurate and that you have the right to offer these services. Providers are
  independent. We do not guarantee qualifications, insurance or checks unless
  your profile says so."
- Checkbox: **"I confirm this application is accurate and I agree to the
  provider terms."**

Buttons: **Back**, **Continue**, and on the last step **Send application**.

**If the submission fails**, the wizard jumps straight to the step that caused
it — so you never have to hunt for the problem.

**After you submit**
1. You are taken to `/account?applied=1`, which shows:
   > **Provider application submitted**
   > You can keep using your customer dashboard while we review it. We aim to
   > check completed applications within 24 hours.
2. The admin gets an in-app notification and the email **"New provider
   application"** with a **Review the application** button.
3. You get the email **"Your provider application is with us"** (heading:
   "Application received") with an **Open your dashboard** button.
4. Your sidebar shows **Provider application: pending**.

**Common rejection messages you might see**
| Message | Cause |
|---|---|
| "Choose active services from the list." | A service you picked has been deactivated by the admin |
| "Choose pilot areas from the list." | A district you picked has been disabled |
| "Add at least one photo of your work." | No photo attached |
| "Add up to 6 photos." | Too many photos |
| "You already have a provider profile. Update it from your provider dashboard." | You applied twice |

### 6.2 The provider dashboard (`/provide`)

Available once you have applied. If your application has not been approved yet
you still get this page: it is where the application lives, and you can change
what you sent while the admin reviews it.

**Navigation:** `My profile` always. `Matching jobs` and `My offers` only once
you are approved — they are never offered to an account that cannot open them.
If you are not approved yet, `My jobs` is offered instead, because you cannot
switch dashboards until the admin approves you.

**Header:** "Provider dashboard" / your **display name** / status badge /
your provider type. Buttons: **Find jobs** and **My offers** (only when
approved) and **View public profile** (always).

**Status panel** — a line that changes with your status:

| Status | What it says |
|---|---|
| Approved | "Your profile is live. Browse matching jobs and send offers when the work fits." |
| Pending | "Your application is with the admin. We usually reply within 2 working days." |
| Rejected | "Your application was not approved. Read the note below and contact the administrator if you think it is a mistake." |
| Suspended | "Your provider profile is suspended. You cannot send new offers while it is suspended." |

An admin's note appears as **"Admin note: {note}"**. A rejection appears as
**"Reason: {reason}"**.

**Profile section** — a form with:

| Field | Rules |
|---|---|
| **I am a** | Individual / Sole trader / Business |
| **Name customers will see** | 2–80 characters |
| **Business name** | Optional, max 120 |
| **About your work** | 40–1500 characters |
| **Price note** | Optional, max 80 |
| **Your services** | Checkboxes, at least one |
| **Your pilot areas** | Checkboxes, at least one |

Guidance under the heading: "Keep your services, areas and photos accurate.
**Changing your name or provider type may send your profile back for review.**"

Button: **Save profile**.

> **Important rule.** If you are approved and you change your **display name** or
> your **provider type**, your profile automatically drops back to **pending**
> and has to be reviewed again. (The admin can turn this off in
> *Public copy and settings* → *Re-approve when name or type changes*.)

**Photos section** — "Add 1 to 6 photos. The first photo is used on your public
profile." Each photo has a **Remove** button. Below the grid, an **Add a
photo** upload (one file at a time) with the button **Upload photo**. At six
photos the upload form is replaced by "You have the maximum of 6 photos."

**Right column** — your service chips, your pilot areas (or "No areas
selected."), and a **Need help?** card pointing at the terms and the
administrator.

### 6.3 Matching jobs (`/provide/jobs`)

Only available to **approved** providers. Anyone else is sent to
`/provide?error=not-approved` with the message "You need an approved provider
profile to browse matching jobs or send offers."

Heading: "Jobs that fit your services" with the sub "Open jobs in your pilot
areas and services. Jobs you have already offered on are not shown here."

**How the match works** — a job appears only when **all** of these are true:

1. The job is **open** or **receiving offers**.
2. Its **postcode district** is one of your selected pilot areas.
3. You offer the job's category, **or its parent category**.
4. You have **not** already made an offer on it — including a withdrawn one.

There is no filter panel. Matching is driven entirely by your saved profile.

**Search box** — "Title, service or postcode", max 80 characters.

**Each job card** shows the status badge, service chip, title, district,
timeframe, offer count and a **View and offer** button.

**Empty state:** "No matching jobs right now" — "We will show open jobs here
when they match your services and pilot areas. Check back soon." with an
**Update your profile** button.

### 6.4 Making an offer (`/jobs/{id}`)

Press **View and offer** and you land on the shared job page. You can offer
only if you do not own the job, your provider status is approved, the job's
district is one of your areas, you cover the service, you have not offered
before, and the job is still open.

If you cannot offer, the page says: "This job is not taking offers from you.
It may be closed, or it may be outside the services or areas you cover."

**The offer form:**

| Field | Rules | Hint |
|---|---|---|
| **Your message** | 20–1000 characters | "Say how you can help, what you would do and anything the customer should know." |
| **Indicative price in pounds** | Optional. Numbers only, up to 12 characters. `£` and commas are stripped. Blank means a quote on inspection. | "Optional. Leave blank for 'Quote on inspection'." |
| **When could you do it?** | Optional, max 80 characters, free text | "Optional, for example 'this weekend'." |

There is **no date picker and no expiry** — the timeframe is free text, and the
price is a single indicative number, not a range.

Button: **Send offer**.

**What happens next**
1. The offer is saved as **Sent**. If the job was still open it flips to
   **Receiving offers**.
2. The customer gets the in-app notification "New offer received" and the
   email **"You have a new offer"**.
3. You are returned to the job page, where your offer now appears under
   **Your offer** with an **Edit your offer** disclosure and a **Withdraw
   offer** button.

**Errors you may see**
| Message | Cause |
|---|---|
| "That job is no longer taking offers." | The job was closed while you were writing |
| "That job is outside the areas you cover." | The district does not match your profile |
| "That job is outside the services you offer." | The category does not match your profile |
| "You have already sent an offer for this job." | Duplicate |
| "Enter a price in pounds, or leave it blank for a quote on inspection." | The price was not a number |
| "You have sent a lot of offers. Wait an hour and try again." | Rate limit: **20 offers per provider per hour** |

### 6.5 My offers (`/provide/offers`)

Heading **My offers** with the sub "Track the offers you have sent. You can
edit or withdraw an offer while it is still submitted."

**Four counters** (across all your offers, not just the filtered view):
`Submitted: {n}` · `Accepted: {n}` · `Declined: {n}` · `Withdrawn: {n}`

**Search box** — "Job, area or message".

**Each offer row** shows the job title (linked), the district, the service, and
a **Your offer** card with the status badge, price, your message and your
timeframe.

**While the offer is "Sent"** you get:
- **Withdraw offer** (asks "Withdraw this offer? You cannot send another offer
  for this job." — withdrawing does not re-open the job to you).
- **Edit this offer** — a disclosure containing:
  | Field | Rules |
  |---|---|
  | **Your message** | 20–1000 characters |
  | **Indicative price in pounds** | Optional, max 12 characters |
  | **When could you do it?** | Optional, max 80 characters |

  Button: **Save offer**.

**Once an offer is Accepted, Declined or Withdrawn it is read-only** — no
edit, no withdraw, no buttons.

**Empty state:** "No offers yet" — "When you send an offer for a matching job,
it will appear here with its status." with a **Find matching jobs** button.

**Note:** contact details are *never* shown on this page. They appear only on
the job page after the customer accepts.

### 6.6 After the customer accepts

You receive the in-app notification "Your offer was accepted" and the email
**"Your offer was accepted"** (heading: "Your offer was accepted") with a
**See contact details** button pointing at the job.

On the job page a green panel reads: **"This offer was accepted. Contact details
are shown above."** — with the customer's name, email and (if they set one)
phone number, and the same for you.

If you were not chosen, you get "Offer not chosen" and the email **"Your offer
was not chosen"** — "The customer chose another offer for '{title}'." with a
**See open jobs** button.

### 6.7 Switching dashboards

Once approved, both dashboards offer a switch, and it goes both ways:

| Where you are | The switch says | It takes you to |
|---|---|---|
| Customer view | **Switch to Provide services** | the provider dashboard, `/provide` |
| Provider view | **Switch to Find help** | the customer dashboard, `/jobs` |

The switch is in the header of both dashboards, in the phone menu of both, and
on `/account`, where it reads **Switch to the provider dashboard** or **Switch
to the customer dashboard**. The switch is remembered. It decides where
sign-in lands you and which navigation the shared pages show — a job page or
your account page. It is not a permission: approval is what opens the provider
dashboard in the first place, and only an approved provider is offered either
switch.

Beside the ROS logo, the header names the view you are looking at: **Customer
view**, **Provider view** or **Admin**. `/account` says the same thing in
words — "You are viewing: the customer dashboard" — so the question is
answered without reading the links.

If you try to switch before approval you get: "That switch is not available" —
"You can switch once your provider application is approved."

You can reach the customer side at any time once you are approved, without
switching: **Customer dashboard** on `/account` takes you to `/jobs`, and the
customer dashboard shows **Post a job** and **My jobs** as usual.

---

## 7. Role 4 — Admin: running the pilot

The admin area needs an account with the `admin` role. A signed-in non-admin
gets a **403**; an anonymous visitor is sent to sign in.

The admin has no customer or provider dashboard. Opening `/jobs`, `/post-job`
or `/provide` sends them to `/admin`. Their own account page is still there,
with the **Admin area** link and no customer or provider links.

**Admin navigation** (a tab strip under the header, not in the main menu):
`Overview` · `Providers` · `Jobs` · `Offers` · `Categories` · `Pilot area` ·
`Users` · `Reports` · `Analytics`.

**Feedback pattern:** every admin action redirects back to the list with a
green "ok" banner or a red "error" banner.

### 7.1 Overview (`/admin`)

Heading **Marketplace overview** with the sub "Review providers, moderate
content, manage the pilot area and change public copy."

**Export buttons:** **Export providers**, **Export jobs**, **Export waitlist**.

**The scope switch** — **Open now**, **Last 7 days**, **Last 30 days**,
**Since launch**. "Open now" is not a time window: it is the current state of
the marketplace. A line under the switch says which is showing, and the live
queues below are always live.

**Six KPI tiles**, each a link into the matching list. The count is the
number, and the line under it says the share and, where it matters, how many
are overdue:

| Tile | Links to | The line under it |
|---|---|---|
| Pending providers | `/admin/providers?status=pending` | "1 overdue — 25% of providers" |
| Approved providers | `/admin/providers?status=approved` | "75% of provider applications" |
| Jobs taking offers | `/admin/jobs?status=taking_offers` | "1 with no offer after 7 days" |
| Closed jobs | `/admin/jobs?status=closed` | "33% of all jobs" |
| Offers | `/admin/offers` | "Sent by providers" |
| Open reports | `/admin/reports` | "50% of all reports" |

**"What needs my attention today"** — two live queues, counted right now.
Each row shows how long the item has been waiting ("4d waiting"), flags the
ones that are past the target (**Overdue**, **Waiting a while**), and opens
the record itself: a job opens the job, a report opens the record it is
about, an application opens the review page. Empty states: "No applications
awaiting review." and "Nothing waiting. Every open job has an offer."

**"Open right now"** (shown under the **Open now** scope) — four figures
counted at this moment: jobs open, open jobs with no offer, applications
awaiting review, reports awaiting a reply. Each says the percentage it is of
the whole.

**"Pilot performance"** (shown under a period scope) — jobs posted in the
period, how many got an offer and how many did not, the median time to the
first offer, and what happened to the jobs that closed.

**"Providers waiting for review"** — the first five pending providers, each
linking to their application, with how long the application has been waiting
and an **Overdue** flag. Empty state: "No applications awaiting review."

**"Open reports"** — the first five open reports with the type, the reason,
how long ago it was raised and a link to the record it is about. Empty
state: "No open reports."

**"Public copy and settings"** — one form per setting, each with its own
**Save** button. The keys rendered come from the database:

| Setting | Control | What it does |
|---|---|---|
| **Pilot notice** | Textarea | The message shown on the landing page and in search |
| **Review turnaround copy** | Textarea | e.g. "We usually review provider applications within 2 working days." |
| **Provider independence notice** | Textarea | The "providers are independent" wording used site-wide |
| **Re-approve when name or type changes** | Select: *Yes, return to pending* / *No, keep live* | Whether editing a display name or provider type sends an approved provider back for review |
| **Support email** | Text | The address shown in the footer and on the contact page |
| **Analytics provider** | Select: *Off* / *First party, cookie free* | Analytics are **off** until you set this to `first-party` |

Saving shows "Setting saved." Switching analytics on takes effect immediately.

### 7.2 Providers (`/admin/providers`)

Heading **Providers** — "Review applications and manage approved provider
profiles." Button: **Export CSV**.

**Search box** — "Name, service or area".

**Status filter pills:** `All` · `Waiting for review` · `Approved` · `Not
approved` · `Suspended`.

**Service filter** — a **Service** dropdown (All services plus every category,
children indented with an em dash) and an **Apply filter** button.

**Each provider card** shows the display name (linked), the account name and
type, a status badge, the pilot areas, the services, and an **Open
application** link. Providers are listed oldest first, so the ones waiting
longest are at the top.

### 7.3 Reviewing a provider (`/admin/providers/{id}`)

Heading = the provider's display name, with the status badge, type and a
**Public profile** link.

**Left column:**
- **Application** — account name, pilot areas, services, bio, price note.
- **More information requested:** {note} (if you asked for it).
- **Rejection reason:** {reason} (if you rejected it).
- **Last reviewed** and **Suspended** dates.
- **Photos** — a grid of their work. "No photos uploaded." when empty.

**Right column — five decision panels.** None of them use a confirmation
dialog; the panels that need input require a reason.

**a) Approve** — visible when the provider is pending or rejected.
> "Approving makes this profile visible in search and lets the provider send
> offers."

If any of the provider's chosen services is marked **Requires extra checks**,
a checkbox appears: **"I have seen the extra evidence required for the selected
categories."** You cannot approve without ticking it — the server re-checks the
flag, so it cannot be bypassed. Forgetting gives: "Confirm you have seen the
evidence required for this category before approving."

Button: **Approve provider**. Result: **"Provider approved."** The provider
becomes visible in search, gets an in-app notification and the email **"You're
approved on Repairs and Other Services"**.

**b) Ask for more information** — visible while pending.
> Label: **"What should they change?"** — required, 10–500 characters.

Button: **Send request**. Result: **"More information requested."** The provider
stays pending and gets the email **"More information needed for your provider
application"**.

**c) Not approved** — visible while pending or approved.
> "Give a clear reason. It is shown to the provider."

Label: **"Reason"** — required, 10–500 characters.

Button: **Reject application**. Result: **"Provider not approved."** The reason
is emailed and shown on the provider's dashboard so they can fix it and apply
again.

**d) Account status** — always visible.
- **Suspend provider** — hides them from search and their public profile
  without deleting anything. Result: **"Provider suspended."** The public
  profile URL then returns 404 for everybody.
- **Reinstate provider** — restores them to approved. Result: **"Provider
  reinstated."**

**e) Remove application** — always visible.
> "This deletes the provider profile, its services and its photos. The account
> stays, so they can apply again. Use suspend to hide someone temporarily."

Label: **"Reason"** — required, 10–500 characters.

Button: **Remove provider**. Result: **"Provider removed."** Their photos are
deleted from storage and the profile, services and photos are deleted from the
database. The account still works and they can apply again.

**Every decision records who made it and when.** The dates appear on the
provider's page.

### 7.4 Jobs (`/admin/jobs`)

Heading **Jobs** — "Moderate job requests. Removing a job hides it from
providers and emails the customer." Button: **Export CSV**.

Search: "Title, customer or postcode". Filters: `All` · `Open` · `Receiving
offers` · `Closed` · `Removed`.

**Each job card** shows the title (linked), the customer's name, the district,
the category, the date, a status badge, a two-line description, the offer
count, and "Removed: {reason}" if it was removed.

**Remove this job** — a disclosure with a required **Reason** (10–500
characters) and the button **Remove job**. Result: **"Job removed."** The job
disappears from providers and the public, and the customer is emailed.

### 7.5 Offers (`/admin/offers`)

Heading **Offers** — "Read every offer sent on the marketplace. Removing an
offer withdraws it from the customer." Button: **Export CSV**.

Search: "Provider, job or message".

**Each offer card** shows the provider name, the job title (linked), the date,
a status badge, **Price:** ("Quote on inspection" if blank), **Timeframe:**
("Not stated" if blank), and the full message.

**Remove this offer** — a disclosure with a required **Reason** and the button
**Withdraw offer**. Result: **"Offer removed."** The offer is withdrawn from
the customer. (The reason is recorded in the audit log but is not stored on the
offer row.)

### 7.6 Categories (`/admin/categories`)

Heading **Categories** — "Categories drive search, job posting and provider
services. Deactivate a category to hide it from new jobs and applications."

**Add a category:**

| Field | Rules |
|---|---|
| **Name** | 2–80 characters |
| **Slug** | 2–80 characters, lowercase letters, numbers and hyphens only |
| **Parent category** | Top level, or a parent category |
| **Sort order** | 0–9999 |
| **Description** | Optional, max 300 |
| **Active** | Checkbox, ticked by default |
| **Requires extra checks** | Checkbox — when ticked, the admin must confirm seeing evidence before approving a provider for that service |

Button: **Add category**.

**The categories seeded for the pilot** (top level, with their children):

| Top-level category | Children |
|---|---|
| Furniture repair and refurbishment | Upholstery · Woodwork and joinery |
| Clothing alterations and repair | Zip and seam repairs · Hemming and resizing |
| Hair braiding and styling | — |
| Household repairs | Flat-pack assembly · Small home fixes |
| Decluttering and organising | — |
| Gardening and outdoor help | Garden tidy-ups |
| Other skills and hobbies | Tutoring and learning help |

Two of these ship with **Requires extra checks** turned on: **Household
repairs** and **Small home fixes**. Any provider who picks one of those must
be confirmed by the admin before they can be approved.

**The list** shows each category with its slug, parent, sort number, a
description, and badges **Active** / **Inactive** and **Extra checks**.

**Per category:**
- **Deactivate** / **Activate** — deactivating hides the category from search,
  the job form and the application form. Existing jobs and provider records are
  untouched. Result: "Category deactivated." / "Category activated."
- **Move up** / **Move down** — the order here is the order everywhere else on
  the site. Use the buttons rather than typing a sort number. Top-level and
  child categories reorder independently. Result: "Category moved up." / "Category
  moved down."
- **Edit category** — a disclosure with the same fields pre-filled, plus the
  **Requires extra checks** toggle. Button: **Save changes**. Result:
  "Category saved."

### 7.7 Pilot area (`/admin/pilot-area`)

Heading **Pilot area** — "Only enabled postcode districts can post jobs, appear
in search and be selected by providers. Disabling a district does not remove
existing jobs."

**Add a district:**

| Field | Rules |
|---|---|
| **Postcode district** | Max 4 characters, e.g. `G12` |
| **Area name** | 2–80 characters, e.g. `West End` |
| **Enabled for the pilot** | Checkbox, ticked by default |

Button: **Add district**.

**The list** shows each district with its area name and an **Enabled** /
**Disabled** badge.

**The districts seeded for the pilot:**

| District | Area |
|---|---|
| G3 | Finnieston, Kelvingrove, Yorkhill, Park and Woodlands |
| G4 | Kelvinbridge, Woodside and Woodlands |
| G11 | Partick, Partickhill, Broomhill, Thornwood and Glasgow Harbour |
| G12 | Hillhead, Dowanhill, Hyndland, Kelvindale, Kelvinside and University of Glasgow |
| G13 | Jordanhill, Anniesland, Temple and Knightswood |
| G14 | Whiteinch, Scotstoun and Yoker |
| G20 | North Kelvinside, Maryhill and Firhill |

The app matches on the **outward district** only (the part before the space),
so each row covers every postcode sector in it — for example G12 covers G12 0,
G12 8 and G12 9.

- **Disable** / **Enable** — a disabled district cannot post jobs, does not
  appear in search and cannot be selected by providers. Existing jobs are left
  alone. Result: "District disabled." / "District enabled."
- **Edit district** — a disclosure with the fields pre-filled. Button:
  **Save changes**. Result: "Pilot area saved."

### 7.8 Users (`/admin/users`)

Heading **Users** — "Suspend an account to block posting jobs, sending offers
and accessing admin areas. Suspension does not delete data."

Search: "Name, email or role".

**Each user card** shows the name, the email, the join date, a role badge
(**Admin** / **Customer**) and a status badge (**Active** / **Suspended**).

- **Suspend account** — one click, no reason. Result: **"Account suspended."**
  The suspended user is bounced out of every protected page to
  `/account?error=suspended`, where they see "Your account is suspended".
- **Reinstate account** — result: **"Account reinstated."**

### 7.9 Reports (`/admin/reports`)

Heading **Reports** — "Reports are raised by customers and providers from
public profiles and job pages. Mark them reviewed or dismissed once handled."

Search: "Type, status or reason".

**Each report card** shows "{Provider|Job} report", the date, a link **Open
reported {provider|job}**, a status badge and the full reason.

While the report is **open** there are two buttons:
- **Mark reviewed** — result: **"Report updated."** The badge becomes
  **Reviewed**.
- **Dismiss** — result: **"Report updated."** The badge becomes **Dismissed**.

Both buttons disappear once the report is resolved.

### 7.10 Analytics (`/admin/analytics`)

Heading **Analytics** — "First party, cookie free events from the last 30
days. No IP address, no user id and no third party script are stored."

**If analytics are off** you get a warning: "Analytics are off. Switch them on
from the overview page by setting the analytics provider to `first-party`.
Nothing is being recorded right now."

**Four KPI tiles** (all labelled "Last 30 days"): **Page views**, **Searches**,
**Jobs posted**, **Provider applications**.

**Event mix** — a bar for each of Views / Searches / Jobs / Applications, plus
a "{total} total" chip.

**At a glance** — Total events, Top event, Top event count, Window (30 days).

**Recent events** — a table with the columns **Event**, **Path**, **Details**,
**When**, showing up to the last 100 events.

### 7.11 CSV exports

| Button | File | Columns |
|---|---|---|
| **Export providers** / `/api/admin/export/providers` | `providers-{date}.csv` | user_id, display_name, account_name, status, provider_type, pilot_areas, services, created_at |
| **Export jobs** / `/api/admin/export/jobs` | `jobs-{date}.csv` | id, title, customer, status, category, district, postcode, offers, created_at, removed_reason |
| **Export offers** / `/api/admin/export/offers` | `offers-{date}.csv` | id, job, provider, status, price_pence, timeframe, created_at |
| **Export waitlist** / `/api/admin/export/waitlist` | `waitlist-{date}.csv` | email, postcode, created_at |
| **Export this view as CSV** / `/api/admin/export/audit` | `audit-history-{date}.csv` | when, who, action, entity_type, entity_id, details, was, now |

The first four exports are **unfiltered** — they include everything. The
audit export carries the filters from the page, so what is downloaded is what
is on screen. Non-admins get a 403 JSON response and no data from any of
them.

### 7.11a Audit history (`/admin/audit`)

**Actions** — the trail of everything an admin has done, newest first.

- **When** is relative and absolute together: "2 days ago" over "17 Dec 2026,
  12:45".
- **Who** is the person who did it, or **System**.
- **What changed** is the action in words — "Approved a provider" — the kind
  of record it was about, and a link that opens that record.
- **Before and after** shows the old value and the new value for a setting or
  a status change.

**Filters** — search over the action, the record and the detail; the action
itself; the person; and a date to count from. **Apply filters** runs them and
**Clear filters** removes them. The filters carry across the page links and
the export.

**Paging** — 50 entries a page, with "Showing 1–50 of 234 entries" and
**Previous** / **Next**.

**Data downloads** — every export that has been downloaded, and who downloaded
it. A download of a list of people is an action worth recording, so it is
kept here.

### 7.12 Going live — the checklist

Before opening the pilot to the public:

1. Confirm the pilot districts on **Pilot area**.
2. Confirm the service list on **Categories**.
3. Replace the pilot copy on `/privacy`, `/terms` and `/cookies` with the
   approved legal text.
4. Set the support email on the overview page.
5. Review every provider waiting for review.
6. Send a test job end to end with two accounts to check the email flow.
7. Turn analytics on if you want them.

---

## 8. The rules that apply everywhere

### Who can open what

| You are | Customer dashboard | Provider dashboard | Provider tools |
|---|---|---|---|
| A customer who has never applied | Yes | No | No |
| An applicant (pending, rejected, suspended) | Yes | Yes, for their own application and status | No |
| An approved provider | Yes | Yes | Yes |
| An admin | No, they are sent to `/admin` | No, they are sent to `/admin` | No, they are sent to `/admin` |

Three rules sit behind that table:

1. **Approval decides what you may open.** An application that has not been
   approved does not open matching jobs or offers.
2. **The page decides the navigation.** A customer page shows customer links.
   A provider page shows provider links. A page both sides open follows
   whichever dashboard you are working in.
3. **No link is ever dead.** Everything in the navigation leads somewhere you
   can actually open.

### Contact release

| Who | Full postcode | Email | Phone |
|---|---|---|---|
| Any visitor | No | No | No |
| A provider, before acceptance | No (district only) | No | No |
| The job's customer | Yes | Yes | Yes (if set) |
| The provider whose offer was accepted | Yes | Yes | Yes (if set) |
| An admin | Yes | Yes | Yes (if set) |

The release happens through a dedicated Postgres function that only fires for
the two parties on that job. It is not a UI toggle.

### Statuses are never colour-only

Every status badge has an **icon and a word**. You never have to guess what a
colour means, and the site reads correctly for colour-blind users.

### Notifications have two channels

1. **In-app** — the bell in the header and the notification centre. Always on.
2. **Email** — a non-blocking outbox. If an email fails, **the user action that
   triggered it still succeeds**. The admin can see failed rows in the
   `notification_deliveries` table and retry them (up to five times per run via
   the daily cron, or immediately via `/api/notifications/retry`).

Optional emails follow the user's notification preferences. **Account, security
and moderation email always sends**, whatever the preferences say.

### Money

Prices are stored as whole pence (integers), never as floating point. A blank
price means "Quote on inspection". The site takes **no payment and no
commission** — the customer and provider arrange and pay for the work directly.

### Coverage is by district, not distance

There are no maps and no radius. A provider covers the districts they select;
a job appears to providers in its district only.

### Every notification links somewhere

Every notification's **Open** link takes you to the job or account page it
refers to. Nothing is a dead end.

---

## 9. Status and badge glossary

### Job status

| Value | Badge | Meaning |
|---|---|---|
| `open` | **Open** | Posted, no offer accepted yet. Accepts offers. |
| `receiving_offers` | **Receiving offers** | At least one offer has been sent. Still accepts offers. |
| `closed` | **Closed** | An offer was accepted, or the customer closed it. No longer accepts offers. |
| `removed` | **Removed** | Removed by an admin. Shows the reason. |

Two flags sit on top of the status: **Completed** (work finished, with a date)
and **Cancelled** (the customer closed the job).

### Offer status

| Value | Badge | Meaning |
|---|---|---|
| `submitted` | **Sent** | Waiting for the customer. Editable and withdrawable. |
| `accepted` | **Accepted** | Chosen. The job closed and contact was released. |
| `declined` | **Declined** | The customer declined it, or chose another offer. |
| `withdrawn` | **Withdrawn** | The provider pulled it. |

### Provider status

| Value | Badge | Meaning |
|---|---|---|
| `pending` | **Waiting for review** | Application submitted, admin reviewing. Cannot send offers. |
| `approved` | **Approved** | Live in search. Can browse matching jobs and send offers. |
| `rejected` | **Not approved** | Reason shown on their dashboard. They can fix it and re-apply. |
| `suspended` | **Suspended** | Hidden from search. Cannot send offers. |

### Report status

| Value | Badge |
|---|---|
| `open` | **Open** |
| `reviewed` | **Reviewed** |
| `dismissed` | **Dismissed** |

### Timeframes

`Today` · `This week` · `Next 2 weeks` · `Flexible`

---

## 10. Troubleshooting

**"A provider says they cannot see their own profile."**
Their account may be suspended. Check **Users** in the admin area.

**"A job is not showing for a provider."**
Check all four: the provider is approved, their pilot areas include the job's
district, they offer that service (or its parent), and the job is still open.

**"An email did not arrive."**
Look at the `notification_deliveries` table in Supabase. A row with status
`failed` and an error explains why. Rows are `queued`, `failed`, `sent` or
`skipped` — `skipped` means the recipient's preferences suppressed an optional
email, `failed` is retryable. The daily cron retries up to five failed rows
per run; you can also call `/api/notifications/retry` from an admin session or
with `Authorization: Bearer $CRON_SECRET`.

**"Someone cannot reach `/admin`."**
They are signed in but their account is not an admin. Set `role = 'admin'` on
their profile row.

**"A signed-in non-admin sees a 403 page."**
That is the intended answer. The role is checked in the middleware before the
page renders, so the status code is a real 403 rather than a page that loads
and then complains.

**"My provider application says pending forever."**
Check the admin queue at `/admin/providers?status=pending`. A new application
also triggers an admin email, so the queue does not depend on someone opening
it.

**"I changed my provider name and my profile went back to pending."**
That is deliberate. Changing your display name or provider type sends an
approved profile back for review. An admin can switch this off in **Public
copy
and settings** → **Re-approve when name or type changes**.

**"I typed more than 500 characters into a report box."**
The server caps reports at 500 characters even though the textarea allows
1000. You will see "Use 500 characters or fewer."

**"The customer never received my offer."**
Check the job status first — offers are refused on closed jobs ("That job is no
longer taking offers.") and outside your areas or services. Also check you are
not over the 20-offers-per-hour limit.

**"The pilot notice mentions G12, G11, G3 and G4 but more districts are
enabled."**
The sidebar copy is a hard-coded string. The live district list is driven by
the database and shown on the landing page and the admin pilot area page.

---

## Appendix A — URL map

### Public
| URL | What it is |
|---|---|
| `/` | Landing page |
| `/search` | Search results (`?service=&postcode=&q=`) |
| `/providers/{id}` | Public provider profile |
| `/contact` | Contact form |
| `/privacy`, `/terms`, `/cookies` | Legal pages |

### Authentication
| URL | What it is |
|---|---|
| `/login` | Sign in (`?next=`, `?registered=1`, `?error=`) |
| `/register` | Create an account (`?next=`) |
| `/forgot-password` | Request a reset link |
| `/reset-password` | Reset with a link, or with a 6-digit code (`?email=`) |
| `/auth/callback` | OAuth / recovery callback (do not visit directly) |

### Customer
| URL | What it is |
|---|---|
| `/jobs` | My jobs |
| `/jobs/{id}` | A job — shared with admins and claiming providers |
| `/post-job` | Post a job |
| `/account` | My account, details, password, dashboard switch |
| `/account/notifications` | Notification centre and email preferences |

### Provider
| URL | What it is |
|---|---|
| `/provide` | Provider dashboard, profile, photos |
| `/provide/apply` | Application wizard (public shell) |
| `/provide/jobs` | Matching jobs |
| `/provide/offers` | My offers |

### Admin
| URL | What it is |
|---|---|
| `/admin` | Overview, exports, public copy and settings |
| `/admin/providers` | Provider queue (`?status=&category=&q=`) |
| `/admin/providers/{id}` | Provider review and decisions |
| `/admin/jobs` | Job moderation (`?status=&q=`) |
| `/admin/offers` | Offer moderation (`?q=`) |
| `/admin/categories` | Service categories |
| `/admin/pilot-area` | Postcode districts |
| `/admin/users` | Accounts and roles |
| `/admin/reports` | Reported content |
| `/admin/analytics` | Cookie-free analytics |

### API
| URL | What it is |
|---|---|
| `/api/admin/export/{providers\|jobs\|offers\|waitlist}` | CSV downloads (admin only) |
| `/api/notifications/retry` | Retry failed notification emails |
| `/api/analytics` | Analytics enablement flag |

---

## Appendix B — Known gaps and rough edges

These are behaviours in the current build that a user or tester may notice.
None of them block the marketplace; they are listed so nobody mistakes a
known quirk for a bug report.

| # | Gap | Effect |
|---|---|---|
| 1 | After posting a job the customer lands on the job page with no "posted" confirmation banner. The action redirects to `/jobs/{id}?created=1` but the page does not read that parameter. | Cosmetic. The job is created and the email is sent. |
| 2 | The same applies to `?offer=sent` after a provider sends an offer. | Cosmetic. The offer card appears on the page. |
| 3 | After a password reset the account page does not show the `?password=updated` confirmation. | Cosmetic. The password is changed and the user is signed in. |
| 4 | The post-job sidebar hard-codes "G12, G11, G3 and G4" while the seeded, enabled districts are G3, G4, G11, G12, G13, G14 and G20. | Copy inconsistency. The live list on the landing page and the admin pilot area page are correct. |
| 5 | The report textarea allows 1000 characters but the server accepts 500. | The user gets "Use 500 characters or fewer." |
| 6 | The provider application wizard is in the public site shell, not the provider dashboard shell. | Cosmetic. `/provide/apply` still works from both entry points. |
| 7 | There is no public provider directory page. | Browsing providers happens through `/search`. |
| 8 | There is no pagination on `/search` or any list. | All matches render on one page. |
| 9 | Admin destructive actions (suspend, reinstate, approve, reject) have no confirmation dialog — only the ones that ask for a reason. | One click applies. |
| 10 | `lib/transitions.ts` is not wired into the pages; the real guards are inline checks in the actions plus the database RPCs. | Behaviour is correct; the shared helper is currently only exercised by unit tests. |
| 11 | Removing an offer as admin does not notify the provider or the customer. | The offer is withdrawn silently. |
| 12 | Suspending a user account as admin does not notify the user. | The user is blocked at their next protected page. |
| 13 | A customer cannot report their own job from the job page (the report form is hidden for the owner), but can report a provider from a provider page. | By design. |
| 14 | The provider dashboard has no numeric KPI tiles. | The only counters in the provider flow are the four offer status counts on `/provide/offers`. |
| 15 | The offer form has no date picker or expiry — "When could you do it?" is free text, and the price is a single indicative number rather than a range. | By design for the pilot. |
| 16 | React 19 clears a form's fields after a server action runs, whether the action succeeded or refused the input. The sign-in form is protected against this; the long forms (post a job, the provider application, the offer, the profile, the contact message) are not. | A validation error on a long form loses what was typed. `components/forms/use-preserved-form.ts` holds the fix and only needs wiring into those forms. |
