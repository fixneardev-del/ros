import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail, Send, Settings2 } from "lucide-react";
import { requireAdmin } from "@/lib/permissions";
import { getEmailAdminData } from "@/lib/data/email-admin";
import { saveEmailTemplateSettingAction, sendMarketingEmailAction } from "@/lib/actions/email-admin";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin email" };

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  placeholder,
  hint,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  placeholder?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-bold">{label}</span>
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="mt-2 block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}

function TextArea({
  label,
  name,
  defaultValue,
  placeholder,
  hint,
  rows = 5,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  hint?: string;
  rows?: number;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-bold">{label}</span>
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
      <textarea
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        rows={rows}
        required={required}
        className="mt-2 block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
    </label>
  );
}

const templateMeta: Record<string, { title: string; description: string; defaults: { subject: string; heading: string; body: string; ctaLabel: string }; hideEnabled?: boolean }> = {
  "auth.welcome": {
    title: "Welcome / onboarding email (after sign-up)",
    description: "Sent when a customer creates an account. Leave fields blank to use the built-in message.",
    defaults: {
      subject: "Welcome to Repairs and Other Services",
      heading: "Welcome to Repairs and Other Services",
      body: "ROS connects people who need repairs and everyday services with trusted local people who have the skills to help.\n\nYour account is ready. Sign in to post a job, find local services, or offer your skills in your community.",
      ctaLabel: "Sign in to your account",
    },
  },
  "auth.onboarding": {
    title: "Onboarding email (getting started)",
    description: "Optional follow-up onboarding email template. Enable if you want to use it as a managed onboarding message.",
    defaults: {
      subject: "Getting started with Repairs and Other Services",
      heading: "Getting started with Repairs and Other Services",
      body: "Here’s how to get started on ROS: post a job if you need help, or set up your provider profile if you offer services.",
      ctaLabel: "Go to your account",
    },
  },
  "auth.signed_in": {
    title: "Sign-in email (after sign-in)",
    description: "Sent after a customer signs in. The sign-in time is always included. Leave fields blank to use the built-in message.",
    defaults: {
      subject: "New sign-in to your account",
      heading: "New sign-in to your account",
      body: "If this was you, there is nothing to do. If you do not recognise this, reset your password now.",
      ctaLabel: "Reset your password",
    },
  },
  "auth.password_reset": {
    title: "Forgot password email",
    description: "Sent when someone requests a password reset. The reset link and code are always included automatically.",
    defaults: {
      subject: "Reset your password for Repairs and Other Services",
      heading: "Reset your password",
      body: "Choose a new password using the button below. The link and the code expire in 1 hour.",
      ctaLabel: "Choose a new password",
    },
    hideEnabled: true,
  },
  "marketing.newsletter": {
    title: "Newsletter / marketing template",
    description: "Saved newsletter template settings (subject/heading/body/CTA) you can reuse when sending marketing emails.",
    defaults: {
      subject: "News from Repairs and Other Services",
      heading: "What’s new at ROS",
      body: "Write your newsletter message here.",
      ctaLabel: "Visit Repairs and Other Services",
    },
  },
};

async function EmailAdminContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const ok = typeof params.ok === "string" ? params.ok : null;
  const error = typeof params.error === "string" ? params.error : null;
  const { settings, campaigns, recentDeliveries, senders } = await getEmailAdminData();
  const newsletter = settings.find((setting) => setting.key === "marketing.newsletter");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="dash-kicker">Admin</p>
          <h1 className="mt-2">Email</h1>
          <p className="mt-2 max-w-[70ch] text-muted">
            Manage customer emails sent by the app. Customise sign-up and sign-in messages, send marketing emails, and review delivery activity.
          </p>
        </div>
      </div>

      {ok ? <div className="mt-5 rounded-control border border-success/30 bg-success-bg px-4 py-3 text-sm text-success-fg">{ok}</div> : null}
      {error ? <div className="mt-5 rounded-control border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger-fg">{error}</div> : null}

      <section className="mt-6 rounded-surface border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <Mail className="size-5 text-primary" aria-hidden />
          <h2 className="text-lg font-bold">Sender addresses</h2>
        </div>
        <p className="mt-2 text-sm text-muted">
          Outbound emails can be sent from these addresses (the domain must be verified in Resend). Inbound emails to the same domain are received by the Resend webhook and stored in the support inbox.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {senders.map((sender) => (
            <div key={sender.key} className="rounded-control border border-line bg-slate-100 p-4">
              <p className="text-sm font-bold text-foreground">{sender.label}</p>
              <p className="mt-1 text-sm text-primary">{sender.email}</p>
              <p className="mt-1 text-xs text-muted">Shown as: {sender.from}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">
          Resend setup: set <code>RESEND_API_KEY</code>, <code>EMAIL_FROM</code>, <code>RESEND_WEBHOOK_SECRET</code> and point the Resend webhook to <code>/api/email/webhook</code>. For inbound receiving, configure the domain in Resend and set <code>RESEND_INBOUND_DOMAIN</code>.
        </p>
      </section>

      <section className="mt-6 rounded-surface border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <Settings2 className="size-5 text-primary" aria-hidden />
          <h2 className="text-lg font-bold">Email templates</h2>
        </div>
        <p className="mt-2 text-sm text-muted">
          Customise automatic and marketing email templates. Use <code>{"{{name}}"}</code> for the customer&apos;s name. Leave a field blank to use the built-in default.
        </p>

        <div className="mt-5 space-y-6">
          {settings.map((setting) => {
            const meta = templateMeta[setting.key] ?? { title: setting.key, description: "", defaults: { subject: "", heading: "", body: "", ctaLabel: "" } };
            return (
              <form key={setting.key} action={saveEmailTemplateSettingAction} className="rounded-control border border-line p-4">
                <input type="hidden" name="key" value={setting.key} />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold">{meta.title}</h3>
                    <p className="mt-1 text-sm text-muted">{meta.description}</p>
                  </div>
                  {meta.hideEnabled ? (
                    <input type="hidden" name="enabled" value="on" />
                  ) : (
                    <label className="inline-flex items-center gap-2 text-sm font-medium">
                      <input type="checkbox" name="enabled" defaultChecked={setting.enabled} className="h-4 w-4 rounded border-line-strong" />
                      Enabled
                    </label>
                  )}
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="block text-sm font-bold">Send from</span>
                    <select name="senderEmail" defaultValue={setting.sender_email || "info@hireros.com"} className="mt-2 block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink">
                      {senders.map((sender) => (
                        <option key={sender.key} value={sender.email}>{sender.label} ({sender.email})</option>
                      ))}
                    </select>
                  </label>
                  <Field label="Subject" name="subject" defaultValue={setting.subject} placeholder={meta.defaults.subject} />
                  <Field label="Heading" name="heading" defaultValue={setting.heading} placeholder={meta.defaults.heading} />
                  <Field label="Button label" name="ctaLabel" defaultValue={setting.cta_label} placeholder={meta.defaults.ctaLabel} />
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <TextArea label="Custom message" name="body" defaultValue={setting.body} placeholder={meta.defaults.body} hint="Optional. Added to the email body. Leave blank to use the built-in message." rows={5} />
                  <div className="space-y-4">
                    <Field label="Button link (optional)" name="ctaUrl" defaultValue={setting.cta_url} placeholder="https://... or /account" hint="Leave blank to use the default link." />
                    <div className="rounded-control bg-slate-100 p-3 text-xs text-muted">
                      <p className="font-bold text-foreground">Placeholders</p>
                      <p className="mt-1"><code>{"{{name}}"}</code> customer name, <code>{"{{email}}"}</code> email, <code>{"{{time}}"}</code> sign-in time (sign-in email).</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <Button type="submit" className="min-h-10 px-4 text-sm">Save template</Button>
                </div>
              </form>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-surface border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <Send className="size-5 text-primary" aria-hidden />
          <h2 className="text-lg font-bold">Send marketing email</h2>
        </div>
        <p className="mt-2 text-sm text-muted">
          Compose and send a marketing or service update email to customers. Use <code>{"{{name}}"}</code> to personalise the greeting.
        </p>

        <form action={sendMarketingEmailAction} className="mt-4 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="block text-sm font-bold">Send from</span>
              <select name="senderEmail" defaultValue={newsletter?.sender_email || "info@hireros.com"} className="mt-2 block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink">
                {senders.map((sender) => (
                  <option key={sender.key} value={sender.email}>{sender.label} ({sender.email})</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-sm font-bold">Audience</span>
              <select name="audience" defaultValue="all_customers" className="mt-2 block w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink">
                <option value="all_customers">All customers (non-admin accounts)</option>
                <option value="marketing_opt_in">Marketing opt-ins only</option>
                <option value="all_users">All users (including admins)</option>
              </select>
            </label>
            <Field label="Subject" name="subject" defaultValue={newsletter?.subject || ""} placeholder="A short update from Repairs and Other Services" required />
            <Field label="Heading" name="heading" defaultValue={newsletter?.heading || ""} placeholder="What’s new in your area" required />
          </div>
          <TextArea label="Message" name="body" defaultValue={newsletter?.body || ""} placeholder="Write the message here..." rows={7} required />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Button label (optional)" name="ctaLabel" defaultValue={newsletter?.cta_label || ""} placeholder="Open Repairs and Other Services" />
            <Field label="Button link (optional)" name="ctaUrl" defaultValue={newsletter?.cta_url || ""} placeholder="https://hireros.com" />
          </div>
          <div className="rounded-control border border-warning/30 bg-warning-bg px-4 py-3 text-sm text-warning-fg">
            Marketing emails should only be sent to people who have agreed to receive them. Use “Marketing opt-ins only” for promotional campaigns.
          </div>
          <Button type="submit" className="min-h-10 px-4 text-sm">Send marketing email</Button>
        </form>
      </section>

      <section className="mt-6 rounded-surface border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">Recent campaigns</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-3 font-semibold">Subject</th>
                <th className="py-2 pr-3 font-semibold">From</th>
                <th className="py-2 pr-3 font-semibold">Audience</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Sent</th>
                <th className="py-2 font-semibold">When</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr><td className="py-3 text-muted" colSpan={6}>No campaigns yet.</td></tr>
              ) : campaigns.map((campaign) => (
                <tr key={campaign.id} className="border-b border-line/60 align-top">
                  <td className="py-2 pr-3 font-medium">{campaign.subject}</td>
                  <td className="py-2 pr-3 text-muted">{campaign.sender_email}</td>
                  <td className="py-2 pr-3 text-muted">{campaign.audience}</td>
                  <td className="py-2 pr-3">{campaign.status} ({campaign.delivered_count}/{campaign.recipient_count}{campaign.failed_count ? `, ${campaign.failed_count} failed` : ""})</td>
                  <td className="py-2 pr-3 text-muted">{campaign.sent_at ? formatDate(campaign.sent_at) : "—"}</td>
                  <td className="py-2 text-muted">{formatDate(campaign.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6 rounded-surface border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">Recent email deliveries</h2>
        <p className="mt-1 text-sm text-muted">Recent outbox rows (transactional and marketing). Provider delivery status updates when Resend webhooks are configured.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-3 font-semibold">To</th>
                <th className="py-2 pr-3 font-semibold">Template</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Delivery</th>
                <th className="py-2 pr-3 font-semibold">Error</th>
                <th className="py-2 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {recentDeliveries.length === 0 ? (
                <tr><td className="py-3 text-muted" colSpan={6}>No deliveries yet.</td></tr>
              ) : recentDeliveries.map((row) => (
                <tr key={row.id} className="border-b border-line/60 align-top">
                  <td className="py-2 pr-3">{row.to_email}</td>
                  <td className="py-2 pr-3 text-muted">{row.template}</td>
                  <td className="py-2 pr-3">{row.status}</td>
                  <td className="py-2 pr-3 text-muted">{row.delivery_status ?? "—"}</td>
                  <td className="py-2 pr-3 text-muted max-w-[280px] truncate" title={row.error ?? ""}>{row.error ?? "—"}</td>
                  <td className="py-2 text-muted">{formatDate(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <div className="h-12 w-64 rounded bg-slate-100" />
          <div className="h-64 rounded-surface bg-slate-100" />
        </div>
      }
    >
      <EmailAdminContent searchParams={searchParams} />
    </Suspense>
  );
}
