# ROS pilot walkthrough

A step-by-step guide for the pilot sign-off. Every record used here is
labelled with a **WT** (walkthrough) prefix so it is always obvious which
records are test data.

---

## 1. The test records

Load them with `supabase/pilot-records.sql` (Supabase SQL editor). The script
is safe to run again.

| Record | Sign in as | What it is for |
|---|---|---|
| **WT Nina Walker** | `customer@wt.ros.test` | The customer. Has one completed job with a review, and one job waiting for offers. |
| **WT Pat Provider** | `provider@wt.ros.test` | The approved provider. Covers **G12** and **Woodwork and joinery**. Has an accepted offer and a 5 star review. |
| **WT Pete Pending** | `pending@wt.ros.test` | An application **under review**. Shows what that stage looks like. |
| **WT Ada Admin** | `admin@wt.ros.test` | The admin. Reviews applications and moderates the community. |

The password for all four is `password123`.

Every job and offer in the walkthrough is prefixed `WT`, so you can search for
`WT` in the admin job list to find them quickly.

To populate a realistic history — jobs that got offers, jobs that did not,
matched, cancelled, closed with no match and removed jobs, reports and a
waitlist — run `supabase/pilot-demo-data.sql` after the records file.

---

## 1a. The admin dashboard

Sign in as **WT Ada Admin**. You land on the overview.

### What needs my attention today

Two live queues, labelled **Open now**:

- **Provider applications awaiting review** — WT Pete Pending is there, with
  how long it has waited and whether it is past the review target.
- **Customers waiting for help** — the open jobs nobody has offered on, with
  their age. Anything waiting more than a week is flagged *Waiting a while*.

Click any row to open the record. **Open the queue** opens the filtered list.

### Pilot performance

Use the **Last 7 days / Last 30 days / Since launch** buttons.

- **Jobs posted** — how many jobs were created in that period.
- **Jobs that got an offer** — *6 of 13 jobs received at least one offer
  (46%)*. Both numbers are always shown.
- **Jobs with no offer** — click it to open the jobs list filtered to the
  open jobs nobody has offered on.
- **Median time to first offer** — measured from the job being posted to its
  first offer. The total number of offers is shown beside it, so you can see
  when many offers went to one job.

### Are customers finding help?

The outcome panel splits the jobs in the period into *completed work*,
*matched but not marked complete*, *cancelled*, *closed with no match*,
*removed by an admin* and *still open*. The line underneath says how many
jobs closed and how many closed with no recorded outcome.

### Where do we need more providers?

Two tables: by service and by pilot postcode district. Each shows the jobs
posted, the open jobs with no offer, the approved providers and the providers
who have sent an offer in the last 30 days. A row with demand and no
providers is marked **gap**.

### Where might we expand next?

The waitlist count, broken down by area and by the service people asked for.
**Open the waitlist** for the full list and the download.

### The support inbox

1. Sign out and send a message from the public **Contact** page.
2. Sign back in as the admin and open **Support inbox**. The message is
   there, marked *Waiting for a reply*.
3. Open **Write a reply**, type an answer and send it. The reply is emailed
   to the sender and kept on the message.
4. The panel at the top shows the mailbox enquiries go to. Change it on
   **Settings** and it changes everywhere at once.

### The community

1. Open **Community** from the header. Read the posts. A pinned post sits at
   the top and says *Pinned by an admin*.
2. Sign in as a member and post a question. It appears in the feed straight
   away, with the kind and your area.
3. Use **Report this post** on any post to raise it with the admin.
4. As the admin, open **Admin → Community**. The monitoring panel shows the
   totals, the breakdown by type and area, the most active members and the
   busiest day.
5. Use **Hide it**, **Pin to the top** and **Remove it** on a post. Each
   action is recorded in the moderation log at the bottom of the page, and
   the author is told when a post is hidden.

### The audit history

Open **Audit history**. It shows every admin action with who did it, when,
and the old and new value for a setting. Every data download is recorded
there too.

---

## 2. Sign in and navigation

**Start signed out.**

1. Open the site. You land on the landing page. You can read everything:
   the FAQ, the trust section, the providers, the community.
2. Go to **Find help** and search for *Woodwork and joinery* in *G12*. You get
   a result list without signing in. This is the guest experience: browse
   freely, but you are asked to sign in as soon as you try to post a job.
3. Try **Post a job**. You are sent to the sign-in page with a note that you
   can browse without an account, and links back to Find help and the
   community. After signing in you land straight back on the job form.

**Where each account lands after signing in:**

| Account | Lands on | Why |
|---|---|---|
| WT Nina Walker (customer) | **Jobs I've posted** | Customers have no provider tools, so this is the default. |
| WT Pat Provider (provider) | **Provider dashboard** | Providers have an approved profile, so the provider view is the default. |
| WT Pete Pending (provider, not approved) | **Provider dashboard** showing *Application under review* | The stage screen opens first. |
| WT Ada Admin | **Admin overview** | Admins always land in the admin area. |

**Switching between the two sides with one account:**

1. Sign in as **WT Pat Provider**.
2. The header shows *Find work*, *My offers* and *My provider profile*.
3. Open **My account** (the round avatar, top right) and press **Switch to Find
   help**. You are now on **Jobs I've posted** with customer navigation.
4. Press **Provide services** in that header to go back to the provider view.
   No second sign-in, no second account.

**The admin area has its own navigation** and is not part of the public menu.
It is reached from the account page.

---

## 3. Customer dashboard and job activity

Sign in as **WT Nina Walker** and open **Jobs I've posted**.

You should see:

- **Three counters**: Open jobs (1), Offers received, Closed jobs (1).
- **Next steps** panel. It calls out the open job that has offers waiting, so
  you go straight to the relevant offer instead of hunting for it.
- **Job progress** bars showing how many jobs are open, have offers, or are
  closed.
- **Your reviews** card. WT Pat has already been reviewed, so it shows the
  average and the written review. On a fresh account it reads *"No reviews
  yet. This customer currently doesn't have any reviews."*
- **Need help or want to make a complaint?** with a link to contact support.

**To see a job that needs attention:** open *WT Build a floating shelf*. The
next step link takes you straight to it.

---

## 4. Provider dashboard and offer tracking

Sign in as **WT Pat Provider**.

- **Three counters**: Offers sent, Waiting for reply, Accepted.
- **Next step** panel with *Find matching jobs* and *Track my offers*.
- **Your reviews** card: the average score, the star row and the written
  review from WT Nina.
- **Leave a review** prompt appears for any completed job you have not
  reviewed yet.
- **Make a complaint** is in the sidebar, alongside *Contact support*.

**Which jobs can I offer on?** *Find work*. Every job there matches your
services and areas. The job cards show the service, the area and the
timeframe.

**What happened to my offers?** *My offers*. Each offer shows its status:
submitted, accepted, declined or withdrawn, and you can edit or withdraw while
it is still submitted.

### The three empty states

| State | What you see |
|---|---|
| **Application under review** | The stage tracker shows *Applied → Under review → Live*. It says how long a decision usually takes, what you can do while you wait, and links to your details and to support. Sign in as **WT Pete Pending** to see it. |
| **No matching jobs right now** | The empty state shows **what ROS is matching you on**: your services and the areas you cover, as chips. It links to *Update profile settings*. |
| **No offers sent yet** | A short message with a **Find work** button. |

### What appears under the bell or by email

| Event | In-app notification | Email |
|---|---|---|
| Provider application sent | — | To the admin |
| Application approved / rejected / more info requested | Yes | Yes |
| New offer received (customer) | Yes | Yes |
| Offer accepted / declined | Yes | Yes (decline is optional, the recipient can turn it off) |
| Job cancelled | Yes | Yes |
| Job completed | Yes | Optional, follows the recipient's preference |
| Report raised | Yes, to the admin | To the admin |

Everything appears under the **bell icon** in the header, with an unread count.
All of it can be turned off per person in **Account → Notifications and email
settings**. A failed email never blocks the action that triggered it: it
is queued and retried.

---

## 5. The full handover, step by step

Use **WT Nina Walker** and **WT Pat Provider** in two different browsers (or
one normal and one private window) so you can hold both sessions.

**1. Post a job and check it matches**

1. As Nina: **Post a job**. Category *Woodwork and joinery*, postcode
   *G12 8QQ* (district G12), any description, timeframe *This week*.
2. Nina's dashboard now shows it under Open jobs, and Next steps calls it
   out.
3. As Pat: **Find work**. The new job is at the top of the list. It matches
   because Pat covers **G12** and offers **Woodwork and joinery**. The job
   card shows both.

**2. Send and track an offer**

4. As Pat: open the job, write an offer, set a price, send it.
5. As Pat: **My offers** shows it as *submitted*, and Nina's dashboard shows
   **Offers received** go up. Nina gets a notification under the bell.
6. As Nina: open the job and review the offer. If more than one offer is in,
   they are listed one after another with the price and message of each, so
   they can be compared side by side.

**3. Accept and close**

7. As Nina: accept the offer. The job closes, Pat's offer shows as
   *accepted*, and both sides get a notification.
8. As Nina (or Pat): **Mark job completed**. This is the step that unlocks
   reviews.
9. As Nina: the job page now shows the review form. Give a rating and a
   comment. As Pat, the same job page shows the review form for reviewing
   the customer.

**4. Close a job with an offer still outstanding**

10. As Nina: post a second job, as Pat send an offer on it, then as Nina
    **Close job** without accepting. Pat's offer shows as *declined* and Pat
    sees the job as closed. Both sides are notified.

**5. One account on both sides**

11. As Pat: **Switch to Find help** on the account page, then **Post a job**.
    Post a job in G12 and Woodwork and joinery.
12. Press **Provide services** to go back to **Find work**. Pat's own job is
    not listed, and Pat cannot send an offer on it. The customer jobs and the
    provider offers are always in separate places: *Jobs I've posted* on one
    side, *My offers* on the other.

**6. Pending approval and re-approval**

13. As Pete Pending: the provider dashboard opens on **Application under
    review**, with the stage tracker.
14. Change a provider's name or provider type in the profile form. The
    profile goes back to pending, the admin is notified, and any existing
    offers stay visible but no new offers can be sent until it is approved
    again.

**7. The community**

15. Sign in as anyone and open **Community** from the header. Read the posts.
    Post a question as a question or a tip. As Ada Admin, open
    **Admin → Community** and hide it. It disappears from the public feed and
    the author can still see it.

---

## 6. Sign-off checklist

- [ ] A customer can find and manage their posted jobs.
- [ ] A customer can respond to offers and close a job.
- [ ] A customer can leave a review after a job is completed.
- [ ] A customer can make a complaint.
- [ ] An approved provider can find eligible work.
- [ ] An approved provider can submit an offer and track its outcome.
- [ ] Both journeys are reachable from the same ROS account.
- [ ] The provider can be left a review and can leave one back.
- [ ] The bell and the emails match the table in section 4.
- [ ] A guest can browse and is asked to sign in at the right moment.
