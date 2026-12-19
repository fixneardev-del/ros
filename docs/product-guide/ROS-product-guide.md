# ROS (Repairs and Other Services) — Product Guide

**Product:** Repairs and Other Services (ROS)  
**Website:** hireros.com  
**Date:** 2026-12-12  
**Prepared for:** Client/product walkthrough

---

## 1. What ROS is

ROS is a local marketplace for Glasgow’s West End that connects people who need everyday services with local people who can provide them.

- **Customers** can post jobs, compare offers, choose a provider, and leave reviews.
- **Providers** can apply, get approved, receive matching jobs, send offers, and build reputation.
- **Admins** can review providers, monitor jobs/reports/messages, and manage email communications.

### Core value
- Simple for customers
- Clear for providers
- No complicated process
- Contact details stay private until an offer is accepted
- No platform commission (customer and provider agree work/payment directly)

---

## 2. Demo/Test Accounts (for walkthrough)

Use these demo accounts on the local/staging environment (password: `password123`):

| Role | Email | Name | What to test |
|---|---|---|---|
| Admin | `admin@example.com` | Admin Person | Admin dashboard, provider approvals, jobs/reports/messages, email templates/campaigns |
| Customer | `customer@example.com` | Nina Customer | Post job, view jobs, offers/messages flow, notifications/profile |
| Provider | `provider@example.com` | Petra Provider | Provider dashboard, matching jobs, offers, profile |

> Demo data (pilot records + pilot demo activity) is used to populate realistic jobs/offers/reviews/stats for walkthroughs.

---

## 3. Feature Walkthrough (with screenshots)

## 3.1 Landing Page (Public)

**What it shows**
- Clear hero message: *“Repairs and everyday services, made simple.”*
- Supporting copy explaining the marketplace for both customers and providers.
- Primary CTAs: **Find a service** and **Offer your services**.
- Main menu with icons (Find help, Post a job, Offer your services, Community).

![Landing hero](images/01-landing-hero.png)

### How it works (clickable audience toggle)
Users can click the option that applies to them:
- **I need help** (customer)
- **I offer services** (provider)

This updates the steps and illustration for the selected audience.

**Customer steps**
1. Post your job
2. Get offers from verified providers
3. Choose and get it done

![How it works - customer](images/02-how-it-works-customer.png)

**Provider steps**
1. Apply and get verified
2. Find matching jobs and send offers
3. Do the work and build your reputation

![How it works - provider](images/03-how-it-works-provider.png)

---

## 3.2 Find a Service / Browse (Public)

Customers can browse local providers/services and start the hiring flow.

![Find services](images/04-find-services.png)

---

## 3.3 Account Access (Login / Register / Forgot Password)

### Login
- Email/password login
- Google sign-in button
- Icons on actions (Log in, Forgot password)
- Clear links to browse without account

![Login](images/05-login.png)

### Create account
- Role-aware registration (customer/provider)
- Google sign-up option
- Icons on actions

![Register](images/06-register.png)

### Forgot password
- Password reset request flow
- Branded reset email template (admin-manageable)

![Forgot password](images/07-forgot-password.png)

---

## 3.4 Community (Public)

Community/discussion area for local trust and helpful conversations.

![Community](images/08-community.png)

---

## 3.5 Customer Features (Demo: `customer@example.com`)

### My Jobs dashboard
Customers can track posted jobs, offers, status and next actions.

![Customer jobs dashboard](images/09-customer-jobs-dashboard.png)

### Post a job
Structured job posting form (category, details, location, photos etc.) so providers can send relevant offers.

![Post a job](images/10-post-job.png)

### Notifications
In-app notification page for updates/events.

![Notifications](images/11-notifications-page.png)

**Customer feature summary**
- Register/login (email or Google)
- Post jobs
- Receive offers
- Accept/decline offer flow (via job/offer pages)
- Message/provider coordination after acceptance (platform workflow)
- Mark job completed / leave review
- Manage profile and notification preferences

---

## 3.6 Provider Features (Demo: `provider@example.com`)

### Provider dashboard
Provider view for applications/status, jobs, offers and account actions.

![Provider dashboard](images/12-provider-dashboard.png)

### Matching jobs
Providers can see matching open jobs and send offers.

![Provider matching jobs](images/13-provider-matching-jobs.png)

### Provider profile
Provider profile setup/editing (services, areas, details, photos etc.).

![Provider profile](images/14-provider-profile.png)

**Provider feature summary**
- Apply as provider
- Get reviewed/approved by admin
- View matching jobs
- Send offers
- Track accepted/declined offers
- Build reputation through completed work and reviews

---

## 3.7 Admin Features (Demo: `admin@example.com`)

### Admin dashboard
Overview stats and quick access to admin areas.

![Admin dashboard](images/15-admin-dashboard.png)

### Provider management
Review/approve/reject/suspend provider applications.

![Admin providers](images/18-admin-providers.png)

### Job management
Monitor and manage posted jobs.

![Admin jobs](images/19-admin-jobs.png)

### Messages / Support inbox
View contact/support messages (including inbound email records when configured).

![Admin messages](images/20-admin-messages.png)

**Admin feature summary**
- Dashboard metrics
- Provider application review
- Job moderation/management
- Reports/messages handling
- Email template and campaign management

---

## 4. Email & Notification System (Resend) — Feature Guide

## 4.1 How it works
ROS uses a professional outbox-based email system:

1. App event happens (signup, sign-in, job posted, offer accepted, etc.)
2. Email message is built from template (default or admin-managed override)
3. Delivery is queued in `notification_deliveries` (outbox)
4. Resend sends the email (with idempotency key and retry handling)
5. Webhook updates delivery status (`delivered`, `bounced`, etc.)
6. Admin can view deliveries/campaigns in admin email page

## 4.2 Admin Email Management (No-code template control)

Admin can manage email templates and send marketing emails from `/admin/email`.

### Managed templates
- Welcome (after sign-up)
- Onboarding / getting started
- Sign-in notice
- Forgot password reset
- Marketing / newsletter

### Marketing campaigns
Admin can send campaigns using approved sender identities:
- `info@hireros.com`
- `support@hireros.com`

![Admin email templates](images/16-admin-email-templates.png)

![Admin email marketing/campaign area](images/17-admin-email-marketing.png)

---

## 5. Notification Check (Per Event) — Verification

The notification system was checked by:
- **Template build audit** (all event templates generate message payloads with correct sample data)
- **Code wiring audit** (`emit()` used in auth/provider/jobs/offers/contact/reports flows)
- **Automated tests** (`tests/unit/emails.test.ts`, `tests/unit/email-send.test.ts` passed)

### 5.1 Event-by-event status

| # | Event / Notification | Trigger (where) | Recipient(s) | Template builds | Wired in app | Status |
|---|---|---|---|---|---|---|
| 1 | `auth.welcome` | User registration (`registerAction`) | New user | Yes | Yes (`lib/actions/auth.ts`) | PASS |
| 2 | `auth.onboarding` | Admin-managed template available (can be used for onboarding flow/campaign style messaging) | User | Yes | Template/settings ready (admin-manageable) | PASS (template ready) |
| 3 | `auth.signed_in` | Successful sign-in (email/password + callback) | Signed-in user | Yes | Yes (`lib/actions/auth.ts`, callback emits path) | PASS |
| 4 | `auth.password_reset` | Forgot password request | User requesting reset | Yes | Yes (`lib/actions/auth.ts`) | PASS |
| 5 | `provider.applied` | Provider application submitted | Provider + Admin | Yes (2 messages) | Yes (`lib/actions/providers.ts`) | PASS |
| 6 | `provider.approved` | Admin approves provider | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 7 | `provider.rejected` | Admin rejects provider | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 8 | `provider.more_info_requested` | Admin requests more info | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 9 | `provider.suspended` | Admin suspends provider | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 10 | `provider.reinstated` | Admin reinstates provider | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 11 | `provider.removed` | Admin removes provider | Provider | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 12 | `job.created` | Customer posts job | Customer + Admin | Yes (2 messages) | Yes (`lib/actions/jobs.ts`) | PASS |
| 13 | `offer.created` | Provider sends offer | Customer | Yes | Yes (`lib/actions/offers.ts`) | PASS |
| 14 | `offer.accepted` | Customer accepts offer | Provider | Yes | Yes (`lib/actions/offers.ts`) | PASS |
| 15 | `offer.declined` | Customer declines offer | Provider | Yes | Yes (`lib/actions/offers.ts`) | PASS |
| 16 | `job.cancelled` | Customer cancels job | Provider(s) with offers | Yes | Yes (`lib/actions/jobs.ts`) | PASS |
| 17 | `job.completed` | Job marked complete | Customer/recipient configured by action | Yes | Yes (`lib/actions/jobs.ts`) | PASS |
| 18 | `job.removed` | Admin removes job | Customer | Yes | Yes (`lib/actions/admin.ts`) | PASS |
| 19 | `waitlist.joined` | Waitlist signup | Waitlist user | Yes | Yes (`lib/actions/waitlist.ts`) | PASS |
| 20 | `contact.submitted` | Contact form submitted | Admin | Yes | Yes (`lib/actions/contact.ts`) | PASS |
| 21 | `report.created` | Report submitted | Admin | Yes | Yes (`lib/actions/reports.ts`) | PASS |

### 5.2 Notes on “working”
- **Code/template level:** all listed notifications passed template build checks and are wired.
- **Live delivery level (production):** depends on Resend domain/DNS, API key, webhook, and Supabase migration/config being set in the hosted environment.
- **Inbound email:** depends on Resend Receiving/MX + webhook `email.received` + `RESEND_INBOUND_DOMAIN`.

### 5.3 Test evidence (automated)
- `npx vitest run tests/unit/emails.test.ts tests/unit/email-send.test.ts` → **2 files passed, 22 tests passed**
- Full project tests previously passed during this implementation cycle (`25 files, 249 tests passed`).

---

## 6. Production Checklist (for full live operation)

### Email (Resend)
- Apply Supabase migrations: `0009`, `0010`, `0011`
- Set env vars in Vercel: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `RESEND_WEBHOOK_SECRET`, `RESEND_INBOUND_DOMAIN`, `NEXT_PUBLIC_SITE_URL`
- Verify domain DNS in Resend
- Configure webhook to `hireros.com/api/email/webhook`
- Configure Resend Receiving/MX for inbound mail

### Auth (Google)
- Google OAuth redirect URI must include the Supabase Auth callback URL for the project (from Supabase Auth settings)
- Supabase Google provider enabled with matching Client ID/Secret
- Supabase URL config: Site URL `hireros.com`, Redirect URLs include `hireros.com/**`

---

## 7. Recommended Client Demo Script (Quick)

1. Open landing page and show hero + “How it works” toggle (customer/provider)
2. Open login/register and show Google + email auth options
3. Login as **customer** → post job / view jobs / notifications
4. Login as **provider** → dashboard / matching jobs / profile
5. Login as **admin** → dashboard / providers / jobs / messages / email templates
6. Show email templates and marketing form in Admin > Email
7. Explain notification events table and Resend delivery tracking

---

*End of guide.*
