# ROS admin guide

Everything an admin needs to run the pilot, in the order you will need it.

---

## 1. Admin access and permissions

### Who can reach the admin area

Only an account whose profile has the `admin` role. The role is set directly
in the database and is never assignable from the app — there is no "make me
an admin" button, on purpose.

### How the check is enforced

Every admin route, page and action is checked **on the server, on every
request**. There is no client-side-only guard anywhere in the admin area.

| Layer | What it does |
|---|---|
| **Route check** | `requireAdmin()` runs in the admin layout before any page renders. A signed-in non-admin gets a real **403 Forbidden** page, not a redirect. A signed-out visitor is sent to sign in. |
| **Page check** | Each admin page calls `requireAdmin()` again, so a page cannot be reached directly without the layout. |
| **Action check** | Every server action starts with `requireAdmin()`. A non-admin calling an action directly gets an error and nothing changes. |
| **Database rules** | Row level security is the real backstop. Every admin table has policies that only match `is_admin()`. A signed-in customer or provider querying the admin tables directly gets **zero rows**, not a filtered page. |
| **Export downloads** | `/api/admin/export/*` checks the role itself before building any file. A non-admin gets a `403` JSON response and no data. |
| **Settings changes** | `updateSiteSetting` requires the admin role, and the change is written to the audit history with the old and new value. |
| **Audit log** | Only an admin can read it. It is written with the service role so an action is never lost because the writer's own permissions were narrow. |

### How to check it yourself

1. Sign out. Open `/admin`. You are sent to the sign-in page.
2. Sign in as **WT Nina Walker** (a customer). Open `/admin` again. You get
   the **403 Forbidden** page.
3. As the same customer, try to open a file directly:
   `/api/admin/export/providers`. You get `{"error":"Forbidden"}` and no
   customer data.
4. Sign in as **WT Pat Provider** (an approved provider) and repeat steps 2
   and 3. Same result.
5. Sign in as **WT Ada Admin**. Everything opens.

### How it is checked automatically

The five steps above are also an automated test, so the claim does not rest on
one person remembering to try it. `tests/e2e/admin-access.spec.ts` asserts:

- an anonymous visitor is sent to sign in and no admin content is served;
- a signed-in customer gets a **403 status**, not a page with the buttons
  hidden, on every admin page — all sixteen of them;
- the export route refuses a customer and returns no rows;
- the export route refuses an anonymous visitor too;
- the admin account gets the admin area and a working export;
- the audit trail can be exported, and the export carries who, when, what
  changed, and the value before and after;
- an admin session cannot be carried into a different account.

Run it with:

```
npm run test:e2e -- admin-access
```

The row level security half of the backstop is covered separately by
`tests/rls/`, which asserts that a signed-in customer querying the admin
tables directly gets zero rows.

### Your own admin account

You need a named account that you control, not a shared one.

1. **Create it.** Sign up with your own email address on the live site, then
   ask whoever holds the database password to run:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'your.address@example');
   ```

2. **Check it worked.** Sign in with that account and open `/admin`.

3. **Recovery, if you are locked out.** The admin role lives in the
   `profiles` table, so recovery does not depend on the app working:

   ```sql
   -- Find the account
   select id, full_name, role from public.profiles where full_name = 'Your Name';

   -- Give yourself the role back
   update public.profiles
   set role = 'admin'
   where id = '<the id above>';
   ```

   If you have forgotten the password as well, use **Forgot password** on
   the sign-in page. ROS sends a short-lived recovery link; there is no
   administrator-only password reset.

4. **Keep a second admin.** If you are the only admin and lose access, you
   need the database password to recover. A second named admin account means
   one of you can always restore the other's role.

5. **If the app cannot reach the database as an admin**, the cause is
   almost always the service key rather than the role. Several parts of the
   admin area need the service-role key: reading the public settings,
   writing the audit trail, recording an export download, and the
   in-app notification outbox. Without it the app still runs, but those
   parts quietly do nothing.

   Check that `SUPABASE_SECRET_KEY` is set in Vercel and holds a real
   `sb_secret_...` value. It must **not** be given a `NEXT_PUBLIC_` prefix:
   Next.js inlines those into the browser bundle, and a service-role key in
   the browser can read and change every row. The application only reads
   `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`; a key stored under
   any other name is ignored.

   To confirm the service key is working, open `/admin/settings`. The
   support email field shows the value that is currently in use. An empty
   field means the settings table could not be read.

---

## 2. The support inbox

**Every message sent through the public contact form arrives at
`/admin/messages`.** You can read it and answer it without leaving the
dashboard.

- The message is **stored and emailed**. If email delivery is broken, the
  message is still in the inbox.
- **Write a reply** sends the email to the sender and keeps a copy of your
  answer on the message, so the history is in one place.
- **Close without replying** clears it from the waiting list.
- The panel at the top tells you **which mailbox enquiries are sent to**.

### Setting the address you control

Go to **Settings → Support email address** and put in the mailbox you
monitor. That address then appears:

- on the public contact page
- in the site footer
- as the destination for contact emails, reports, and new provider
  applications
- on the support inbox panel, so you can always see where messages go

Until you change it, the site falls back to the `SUPPORT_EMAIL` environment
variable, and then to `ADMIN_NOTIFICATION_EMAIL`.

### The other automated emails

| Email | Goes to |
|---|---|
| Contact form message | The support address above |
| New content report | The support address above |
| New provider application | The support address above |
| Password reset | The person who asked for it |
| Offer received, offer accepted, job cancelled | The customer or provider it is about |

All of them are queued before sending, so a temporary mail failure never
blocks the action that triggered it. The queue is retried by a daily job.

---

## 3. The overview, explained

The overview answers three questions. Every figure says what it counts.

### What needs my attention today

Two live queues, counted **right now** rather than over a period. They are
labelled **Open now** so they are never confused with a historical figure.

- **Provider applications awaiting review** — how long each application has
  waited, and whether it is past the published review target. The target is
  read from the **review turnaround** setting, so the queue and the promise
  on the site can never disagree.
- **Customers waiting for help** — open jobs nobody has offered on, and
  reports that need a reply. Anything waiting more than a week is flagged.

Click any item to open the record. Use **Open the queue** to see the whole
filtered list.

### Are customers receiving offers?

| Figure | What it means |
|---|---|
| **Jobs posted** | Jobs created inside the chosen period. |
| **Jobs that got an offer** | How many of those jobs received **at least one** offer, with the percentage and both numbers: *6 of 13 jobs received at least one offer (46%)*. |
| **Jobs with no offer** | How many received **no offer at all**. |
| **Median time to first offer** | The middle value of the time between a job being posted and its first offer. Measured per job, so a job with ten offers counts once. |

**Total offers** is shown alongside. It is deliberately a different number
from the job count: ten offers on one job is ten offers but one job.

**Which jobs are included:** every job created inside the period, whatever its
status. Test records are excluded. **The period** is chosen with the
Last 7 days / Last 30 days / Since launch buttons, and it applies to the
performance figures only. The live queues above always count right now.

### Are customers actually finding help?

What happened to the jobs in the period, split by outcome:

| Outcome | What it means |
|---|---|
| **Completed work** | An offer was accepted and the job was marked complete. |
| **Matched, not marked complete** | An offer was accepted but the job was never marked complete. |
| **Cancelled** | The customer cancelled the job. |
| **Closed with no match** | The job was closed without an offer being accepted. |
| **Removed by an admin** | A moderator removed the job. |
| **Still open** | The job is still taking offers. |

A closed job with no recorded outcome is shown as **closed with no match**
rather than hidden, so nothing is quietly missing.

**What changes a job's status:**

| Action | Result |
|---|---|
| A provider sends an offer | `open` → `receiving_offers` |
| The customer accepts an offer | → `closed`, with the accepted offer recorded |
| The customer or the accepted provider marks it complete | `completed_at` is set |
| The customer cancels | `cancelled_at` is set |
| The customer closes the job with nothing accepted | → `closed`, no accepted offer |
| An admin removes the job | → `removed`, with a reason |

### Where do we need more providers?

Two tables, one by service and one by pilot postcode district.

| Column | What it means |
|---|---|
| **Jobs** | Jobs posted in the period for that service or area. |
| **Open, no offer** | Jobs still open where nobody has offered. These are the ones going unanswered. |
| **Providers** | Approved providers covering that service or area. |
| **Active** | Approved providers who **sent an offer in the last 30 days**. |

A child service counts with its parent, so "woodwork" demand sits against
"furniture repair" supply. A row with **Open, no offer** above zero and
**no providers** is marked `gap` — that is demand with no supply behind it.

### Where might we expand next?

The waitlist: how many people are waiting, broken down by **area** and by
**the service they asked for**. Open **Waitlist** in the navigation for the
full list and to download it.

### Counts at a glance

The live totals. Click any card to open the records behind the number, with
the filters already applied.

---

## 4. Public copy and settings

Settings live on their own page. Each one says **what it controls** and
**where a customer sees it**, and every change takes effect immediately.

| Setting | What it controls | Where it appears |
|---|---|---|
| **Pilot area notice** | The message when someone searches outside the pilot area | Find help |
| **Support email address** | The mailbox for enquiries, and where replies go | Contact page, footer, automated emails, support inbox |
| **Provider independence notice** | The wording about qualifications, insurance and checks | Every public provider profile |
| **Provider review turnaround** | How long you promise to review an application. Also the threshold the review queue flags as overdue | Provider dashboard, provider application page, review queue |
| **Re-approve after a material change** | Whether a change of trading name or provider type sends the profile back for review | Applies when a provider edits their profile |
| **Analytics** | Turns on the first-party, cookie-free usage counter | The Analytics tab reads it |

### Which edits trigger re-approval

With the setting **on**, changing either of these sends an approved profile
back to pending:

- the **trading name**
- the **provider type** (individual, sole trader, business)

A **minor edit**, such as rewriting the bio, adding a photo or changing a
photo caption, does **not** trigger re-approval.

While a profile is back under review:

- it **keeps its public page** and stays visible in search
- it **cannot send new offers**
- **existing offers stay exactly as they are** — an offer sent before the
  change is not withdrawn
- the provider sees the *Application under review* screen with the reason
- you get a notification and can see it in the review queue

---

## 5. What "approved provider" means

**ROS reviewed the profile before it went live.** That is the whole of it.

An approval checks that the application is complete and suitable to
publish: the details are there, the services and pilot areas are listed, and
a photo of their work is added. The public badge says **Profile reviewed by
ROS** rather than "approved", because it is not an endorsement.

**ROS does not verify qualifications, insurance or checks.** Anything a
provider lists about those is **their own declaration**. The public profile
says so in plain words.

---

## 6. Exports

Exports live in the tab whose data they are, at the bottom of the list.

| Export | Contains | Columns |
|---|---|---|
| **All providers** | Every provider, whatever status | id, trading name, account name, status, provider type, pilot areas, services, date joined |
| **All jobs** | Every job, including removed ones | id, title, customer, status, service, district, postcode, number of offers, date posted, removal reason |
| **All offers** | Every offer, whatever status | id, job, provider, status, price in pence, timeframe, date sent |
| **Waitlist** | Everyone on the waitlist | email, postcode, district, service wanted, date joined |
| **This view as CSV** (audit page) | The audit trail, **as filtered on the page** | when, who, action, kind of record, record, details, old value, new value |

**Every download contains the full list, not the filtered or searched view** —
except the audit export, which follows the page, so what is downloaded is what
is on screen. The screen says so above the button.

**Who can download:** only an admin. The check runs on the server for each
download.

**Downloads are logged.** Every download is written to the export log with
the admin who made it, what was downloaded and how many rows it contained.
The log is on the **Audit history** page.

---

## 7. The audit history

**/admin/audit** records every admin action: who did it, when, and what the
value was before and after.

For a settings change it shows the old value and the new value. It covers
settings changes, provider approvals, rejections, suspensions and
reinstatements, profile edits, job removals, offer removals, report
resolutions, category and pilot area changes, reviews, community moderation
and every data download.

**It can be searched, narrowed and exported.**

- **Search** over the action, the record and the detail.
- **Action** — the list is the actions actually present in the trail, each
  with a written label.
- **Who** — the person who did it.
- **Since** — a date to count from.
- **Paging** — 50 entries a page, with the total on screen.
- **Export this view as CSV** — the filters carry over, so the download is
  what is on screen.
- Each row opens the record it describes, so a trail entry is a route into
  the thing it is about rather than a description with no way to act.

---

## 8. Test records and live figures

A profile can be marked as a **test record**. When it is:

- its jobs, offers and reports are **left out of every pilot figure** on the
  overview
- the overview tells you how many were excluded, so the numbers are never
  silently different from the raw data

Only an admin can set or clear the flag. A member cannot mark their own
profile as a test record.

The demo data in `supabase/pilot-demo-data.sql` uses the `WT` prefix on
every record, so test data is always obvious.

**Analytics is counted separately.** The overview counts jobs, offers and
providers that really happened. The Analytics tab counts how the site is
being used — page views, searches, jobs posted and applications sent. A
test visit is still a visit, so test records are **not** excluded from
Analytics.

---

## 9. Moderating the community

**/admin/community** is where the community is watched and moderated.

### Monitoring

Live counts, taken right now:

| Figure | What it means |
|---|---|
| **Posts in total** | Every post, with how many arrived in the last 7 and 30 days. |
| **Visible in the feed** | How many are showing, and how many are hidden. |
| **Pinned to the top** | How many are pinned above the rest of the feed. |
| **Reported and open** | Posts someone has asked an admin to look at. |

Underneath: posts by type, posts by area, the most active members, and the
busiest day so far.

### Moderating a post

| Action | What it does |
|---|---|
| **Hide it** | Takes the post out of the public feed. The author is told and can be unhidden. |
| **Put it back** | Makes a hidden post visible again. |
| **Pin to the top** | Keeps the post above the rest of the feed, so a useful thread stays at the top. |
| **Unpin it** | Takes it out of the pinned position. |
| **Remove it** | Deletes the post. The record of the removal is kept in the moderation log. |

Every action is written to the **audit history** and to the **moderation
log** on the same page, with who did it and when.

### Filters

Use the **All posts / Visible / Hidden / Reported / Pinned** filter to work
through one queue at a time. The counts sit beside the filters.

### Reporting a post

Anyone can report a post from the community page. A report on a community
post appears in the **Reported posts** section at the top of the admin page
and in the main reports queue.

---

## 10. The one theme across the site

Every page — the landing page, the public pages, the sign-in pages, the
customer dashboard, the provider dashboard and the admin area — reads its
colours from **`app/theme.css`**. There is one palette, so a colour never
means two different things on two different pages.

The palette is the ROS landing design: a warm cream page, a deep forest
green for actions and links, mint for highlights and warm sand for the
lines between things.

To change a colour, change it in `app/theme.css`. The scope files
(`design-system.css`, `studio.css`, `dash.css`, `ros-landing.css`) read
from it rather than repeating the values.

---

## 11. What to do if a number looks wrong

The dashboard distinguishes three states, so a broken figure is never
mistaken for a real one:

| State | What you see |
|---|---|
| **A genuine zero** | The figure shows `0`, and the panel says so in words — *"Nothing waiting. Every open job has an offer."* |
| **Still loading** | The panel shows a grey placeholder while the data arrives. |
| **A failed request** | A red banner at the top: *"Some figures could not be loaded: jobs, offers. The counts below may be incomplete."* |

If you see the red banner, the counts below it may be incomplete. Refresh,
and check the database connection if it keeps happening.
