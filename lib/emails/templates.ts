export interface EmailMessage {
  template: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  /**
   * The domain event that produced this message. It is attached to the
   * Resend request as a tag so a delivery can be traced back to the trigger
   * that caused it.
   */
  event?: string;
  /** Optional sender identity override (`Name <email@...>`). */
  from?: string;
}

export type EmailTemplateOverride = {
  enabled?: boolean;
  senderEmail?: string;
  subject?: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaUrl?: string;
};

export type EmailTemplateOverrides = Partial<Record<string, EmailTemplateOverride>>;

function applyPlaceholders(value: string, vars: Record<string, string>) {
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => vars[key] ?? "");
}

function normaliseOverride(value: string | undefined | null) {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

function paragraphsFromText(value: string) {
  return value
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => paragraph(part))
    .join("");
}

export function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function layout(
  heading: string,
  body: string,
  cta?: { label: string; url: string },
  preview?: string,
) {
  const ctaHtml = cta
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#1F3A5F;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:700">${escapeHtml(cta.label)}</a></p>`
    : "";
  // The preheader is the snippet a mail client shows next to the subject.
  // It is hidden in the body so the first visible line stays the heading.
  const preheader = preview
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(preview)}</div>`
    : "";

  return `<!doctype html>
<html lang="en-GB">
  <body style="margin:0;background:#F3F6F8;color:#14253F;font-family:Atkinson Hyperlegible, Arial, sans-serif">
    ${preheader}
    <div style="max-width:600px;margin:0 auto;padding:32px 20px">
      <div style="background:#ffffff;border:1px solid #CBD5DD;border-radius:14px;padding:32px">
        <p style="margin:0 0 8px;font-size:14px;color:#475666">Repairs and Other Services</p>
        <h1 style="margin:0 0 20px;font-size:26px;line-height:1.2">${escapeHtml(heading)}</h1>
        ${body}
        ${ctaHtml}
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#475666">Providers are independent. We do not guarantee qualifications, insurance or checks unless a profile says so.</p>
    </div>
  </body>
</html>`;
}

function textLayout(heading: string, body: string, cta?: { label: string; url: string }) {
  return [
    "Repairs and Other Services",
    "",
    heading,
    "",
    body,
    cta ? `\n${cta.label}: ${cta.url}` : "",
    "",
    "Providers are independent. We do not guarantee qualifications, insurance or checks unless a profile says so.",
  ]
    .filter(Boolean)
    .join("\n");
}

function paragraph(text: string) {
  return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">${escapeHtml(text)}</p>`;
}

function quote(text: string) {
  return `<blockquote style="margin:0 0 16px;padding:12px 16px;background:#F3F6F8;border-left:3px solid #F2B01E;font-size:16px;line-height:1.6">${escapeHtml(text)}</blockquote>`;
}

/** A one-time code, sized to be read on a phone without zooming. */
function codeBlock(code: string) {
  return `<p style="margin:0 0 16px;padding:16px;background:#F3F6F8;border:1px solid #CBD5DD;border-radius:8px;font-family:ui-monospace, SFMono-Regular, Menlo, monospace;font-size:28px;letter-spacing:6px;text-align:center;font-weight:700">${escapeHtml(code)}</p>`;
}

/**
 * Builds one marketplace message from its default copy and an optional admin
 * override. A disabled override removes the message entirely; an override with
 * a custom body replaces the default paragraphs but keeps the same call to
 * action unless a custom label or URL is also given.
 */
function marketMessage(input: {
  template: string;
  to: string;
  override?: EmailTemplateOverride;
  vars: Record<string, string>;
  heading: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  cta?: { label: string; url: string };
  preview?: string;
}): EmailMessage[] {
  if (!input.to) return [];
  if (input.override?.enabled === false) return [];

  const heading = applyPlaceholders(
    normaliseOverride(input.override?.heading) ?? input.heading,
    input.vars,
  );
  const subject = applyPlaceholders(
    normaliseOverride(input.override?.subject) ?? input.subject,
    input.vars,
  );
  const customBody = normaliseOverride(input.override?.body);
  const bodyHtml = customBody
    ? paragraphsFromText(applyPlaceholders(customBody, input.vars))
    : input.bodyHtml;
  const bodyText = customBody
    ? applyPlaceholders(customBody, input.vars)
    : input.bodyText;

  const ctaLabel = normaliseOverride(input.override?.ctaLabel) ?? input.cta?.label;
  const ctaUrlValue = normaliseOverride(input.override?.ctaUrl) ?? input.cta?.url;
  const ctaUrl = ctaUrlValue
    ? applyPlaceholders(ctaUrlValue, input.vars)
    : undefined;
  const cta = ctaLabel && ctaUrl ? { label: ctaLabel, url: ctaUrl } : undefined;
  const fromEmail = normaliseOverride(input.override?.senderEmail);

  return [
    {
      template: input.template,
      to: input.to,
      subject,
      html: layout(heading, bodyHtml, cta, input.preview),
      text: textLayout(heading, bodyText, cta),
      ...(fromEmail ? { from: fromEmail } : {}),
    },
  ];
}

/** A stable, readable time for security emails. The site serves Glasgow. */
function formatLondonTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(date);
}

export function buildEmailMessages(
  event: string,
  payload: Record<string, unknown>,
  siteUrl: string,
  overrides: EmailTemplateOverrides = {},
): EmailMessage[] {
  const text = (key: string) => String(payload[key] ?? "");
  const messages: EmailMessage[] = [];
  const override = overrides[event];

  switch (event) {
    case "auth.welcome": {
      const email = text("email");
      if (!email) break;
      if (override?.enabled === false) break;

      const name = text("name");
      const needsConfirmation = payload.needsConfirmation === true;
      const vars = { name: name || "there", email, siteUrl };

      const defaultHeading = needsConfirmation
        ? "Welcome to Repairs and Other Services — confirm your email"
        : "Welcome to Repairs and Other Services";
      const defaultSubject = needsConfirmation
        ? "Confirm your email for Repairs and Other Services"
        : "Welcome to Repairs and Other Services";
      const greeter = name ? `Hi ${name}, welcome to Repairs and Other Services.` : "Welcome to Repairs and Other Services.";
      const nextStep = needsConfirmation
        ? "Please confirm your email address, then sign in to get started."
        : "Your account is ready. Sign in to post a job, find local services, or offer your skills in your community.";
      const defaultBody = `${paragraph(greeter)}${paragraph("ROS connects people who need repairs and everyday services with trusted local people who have the skills to help.")}${paragraph(nextStep)}`;
      const defaultCta = { label: "Sign in to your account", url: `${siteUrl}/login` };

      const heading = applyPlaceholders(normaliseOverride(override?.heading) ?? defaultHeading, vars);
      const subject = applyPlaceholders(normaliseOverride(override?.subject) ?? defaultSubject, vars);
      const customBody = normaliseOverride(override?.body);
      const body = customBody
        ? `${paragraph(greeter)}${paragraphsFromText(applyPlaceholders(customBody, vars))}`
        : defaultBody;
      const ctaLabel = normaliseOverride(override?.ctaLabel) ?? defaultCta.label;
      const ctaUrl = normaliseOverride(override?.ctaUrl) ?? defaultCta.url;
      const fromEmail = normaliseOverride(override?.senderEmail);

      messages.push({
        template: "auth.welcome",
        to: email,
        subject,
        html: layout(
          heading,
          body,
          { label: ctaLabel, url: ctaUrl },
          needsConfirmation
            ? "Confirm your email to finish setting up your account."
            : "Your account is ready.",
        ),
        text: textLayout(heading, customBody ? `${greeter}\n\n${applyPlaceholders(customBody, vars)}` : `${greeter} ${nextStep}`, {
          label: ctaLabel,
          url: ctaUrl,
        }),
        ...(fromEmail ? { from: fromEmail } : {}),
      });
      break;
    }

    case "auth.onboarding": {
      const email = text("email");
      if (!email) break;
      if (override?.enabled === false) break;

      const name = text("name");
      const vars = { name: name || "there", email, siteUrl };
      const defaultHeading = "Getting started with Repairs and Other Services";
      const defaultSubject = "Getting started with Repairs and Other Services";
      const greeter = name ? `Hi ${name},` : "Hello,";
      const defaultBody = `${paragraph(greeter)}${paragraph("Here’s how to get started on ROS: post a job if you need help, or set up your provider profile if you offer services.")}${paragraph("You can explore local services, message through the platform, and manage everything from your account.")}`;
      const defaultCta = { label: "Go to your account", url: `${siteUrl}/account` };

      const heading = applyPlaceholders(normaliseOverride(override?.heading) ?? defaultHeading, vars);
      const subject = applyPlaceholders(normaliseOverride(override?.subject) ?? defaultSubject, vars);
      const customBody = normaliseOverride(override?.body);
      const body = customBody ? `${paragraph(greeter)}${paragraphsFromText(applyPlaceholders(customBody, vars))}` : defaultBody;
      const ctaLabel = normaliseOverride(override?.ctaLabel) ?? defaultCta.label;
      const ctaUrl = normaliseOverride(override?.ctaUrl) ?? defaultCta.url;
      const fromEmail = normaliseOverride(override?.senderEmail);

      messages.push({
        template: "auth.onboarding",
        to: email,
        subject,
        html: layout(heading, body, { label: ctaLabel, url: ctaUrl }, "Getting started on Repairs and Other Services."),
        text: textLayout(heading, customBody ? `${greeter}\n\n${applyPlaceholders(customBody, vars)}` : `${greeter} Here’s how to get started on ROS.`, { label: ctaLabel, url: ctaUrl }),
        ...(fromEmail ? { from: fromEmail } : {}),
      });
      break;
    }

    case "auth.signed_in": {
      const email = text("email");
      if (!email) break;
      if (override?.enabled === false) break;

      const name = text("name");
      const when = formatLondonTime(text("signedInAt"));
      const vars = { name: name || "there", email, time: when, siteUrl };

      const defaultHeading = "New sign-in to your account";
      const defaultSubject = "New sign-in to your account";
      const greeter = name ? `Hi ${name}.` : "Hello.";
      const whenText = when
        ? `Your account was used to log in on ${when} (UK time).`
        : "Your account was used to log in.";
      const defaultBody = `${paragraph(greeter)}${paragraph(whenText)}${paragraph("If this was you, there is nothing to do. If you do not recognise this, reset your password now.")}`;
      const defaultCta = { label: "Reset your password", url: `${siteUrl}/forgot-password` };

      const heading = applyPlaceholders(normaliseOverride(override?.heading) ?? defaultHeading, vars);
      const subject = applyPlaceholders(normaliseOverride(override?.subject) ?? defaultSubject, vars);
      const customBody = normaliseOverride(override?.body);
      const body = customBody
        ? `${paragraph(greeter)}${paragraph(whenText)}${paragraphsFromText(applyPlaceholders(customBody, vars))}`
        : defaultBody;
      const ctaLabel = normaliseOverride(override?.ctaLabel) ?? defaultCta.label;
      const ctaUrl = normaliseOverride(override?.ctaUrl) ?? defaultCta.url;
      const fromEmail = normaliseOverride(override?.senderEmail);

      messages.push({
        template: "auth.signed_in",
        to: email,
        subject,
        html: layout(
          heading,
          body,
          { label: ctaLabel, url: ctaUrl },
          "A sign-in notice from Repairs and Other Services.",
        ),
        text: textLayout(heading, customBody ? `${greeter} ${whenText}\n\n${applyPlaceholders(customBody, vars)}` : `${greeter} ${whenText} If this was not you, reset your password.`, {
          label: ctaLabel,
          url: ctaUrl,
        }),
        ...(fromEmail ? { from: fromEmail } : {}),
      });
      break;
    }

    case "auth.password_reset": {
      const email = text("email");
      const resetUrl = text("resetUrl");
      if (!email || !resetUrl) break;
      // Password reset should never be disabled by template settings.

      const name = text("name");
      const code = text("code");
      const minutes = Number(payload.expiresInMinutes) || 60;
      const expiry = minutes === 60 ? "1 hour" : `${minutes} minutes`;
      const vars = { name: name || "there", email, expiry, siteUrl };

      const defaultHeading = "Reset your password";
      const defaultSubject = "Reset your password for Repairs and Other Services";
      const greeting = name
        ? `Hi ${name}, we received a request to reset the password for ${email}.`
        : `We received a request to reset the password for ${email}.`;
      const codeHtml = code ? codeBlock(code) : "";
      const codeText = code ? ` Or enter this code: ${code}.` : "";
      const customBody = normaliseOverride(override?.body);
      const body = `${paragraph(greeting)}${customBody ? paragraphsFromText(applyPlaceholders(customBody, vars)) : paragraph(`Choose a new password using the button below. The link and the code expire in ${expiry}.`)}${codeHtml}${paragraph("If you did not ask for this, you can ignore this email. Your password will not change.")}`;

      const heading = applyPlaceholders(normaliseOverride(override?.heading) ?? defaultHeading, vars);
      const subject = applyPlaceholders(normaliseOverride(override?.subject) ?? defaultSubject, vars);
      const ctaLabel = normaliseOverride(override?.ctaLabel) ?? "Choose a new password";
      const fromEmail = normaliseOverride(override?.senderEmail);

      messages.push({
        template: "auth.password_reset",
        to: email,
        subject,
        html: layout(
          heading,
          body,
          { label: ctaLabel, url: resetUrl },
          `Reset your password. The link and code expire in ${expiry}.`,
        ),
        text: textLayout(
          heading,
          `${greeting} ${customBody ? applyPlaceholders(customBody, vars) : `Choose a new password with the link below. The link and the code expire in ${expiry}.`}${codeText} If you did not ask for this, you can ignore this email.`,
          { label: ctaLabel, url: resetUrl },
        ),
        ...(fromEmail ? { from: fromEmail } : {}),
      });
      break;
    }

    case "provider.applied": {
      const providerEmail = text("providerEmail");
      const adminEmail = text("adminEmail");
      const name = text("providerName");

      if (providerEmail) {
        const heading = "Application received";
        const body = `${paragraph(`Thanks, ${name}. We have your provider application and will review it.`)}${paragraph("You can add more photos or update your profile while you wait.")}`;
        messages.push({
          template: "provider.applied.provider",
          to: providerEmail,
          subject: "Your provider application is with us",
          html: layout(heading, body, { label: "Open your dashboard", url: `${siteUrl}/provide` }),
          text: textLayout(heading, `Thanks, ${name}. We have your provider application and will review it.`, {
            label: "Open your dashboard",
            url: `${siteUrl}/provide`,
          }),
        });
      }

      if (adminEmail) {
        const heading = "New provider to review";
        const body = `${paragraph(`${name} has applied to become a provider.`)}`;
        messages.push({
          template: "provider.applied.admin",
          to: adminEmail,
          subject: "New provider application",
          html: layout(heading, body, { label: "Review the application", url: `${siteUrl}/admin/providers` }),
          text: textLayout(heading, `${name} has applied to become a provider.`, {
            label: "Review the application",
            url: `${siteUrl}/admin/providers`,
          }),
        });
      }
      break;
    }

    case "provider.approved": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "You're approved";
      const body = `${paragraph(`Your provider profile is now public, ${name}. You can see open jobs that match your services and areas.`)}${paragraph("Send an offer when a job suits you. The customer will see your message and price.")}${paragraph("Your customer dashboard is still available. Use the switch on My account or in the dashboard menu to move between Find help and Provide services.")}`;
      messages.push({
        template: "provider.approved",
        to: email,
        subject: "You're approved on Repairs and Other Services",
        html: layout(heading, body, { label: "See open jobs", url: `${siteUrl}/provide/jobs` }),
        text: textLayout(heading, `Your provider profile is now public, ${name}. You can see open jobs that match your services and areas. Send an offer when a job suits you. The customer will see your message and price.

Your customer dashboard is still available. Use the switch on My account or in the dashboard menu to move between Find help and Provide services.`, {
          label: "See open jobs",
          url: `${siteUrl}/provide/jobs`,
        }),
      });
      break;
    }

    case "provider.rejected": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "Application not approved";
      const body = `${paragraph(`We could not approve your application this time, ${name}.`)}${quote(text("reason"))}${paragraph("You can update your profile and apply again.")}`;
      messages.push({
        template: "provider.rejected",
        to: email,
        subject: "Your provider application was not approved",
        html: layout(heading, body, { label: "Update your profile", url: `${siteUrl}/provide` }),
        text: textLayout(heading, `We could not approve your application this time, ${name}. Reason: ${text("reason")}`, {
          label: "Update your profile",
          url: `${siteUrl}/provide`,
        }),
      });
      break;
    }

    case "provider.suspended": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "Your provider profile is suspended";
      const body = `${paragraph(`Your provider profile is suspended, ${name}. You cannot send new offers while it is suspended.`)}${quote(text("reason"))}${paragraph("Contact the administrator to resolve this.")}`;
      messages.push({
        template: "provider.suspended",
        to: email,
        subject: "Your provider profile is suspended",
        html: layout(heading, body, { label: "Open your dashboard", url: `${siteUrl}/provide` }),
        text: textLayout(heading, `Your provider profile is suspended, ${name}. Reason: ${text("reason")}`, {
          label: "Open your dashboard",
          url: `${siteUrl}/provide`,
        }),
      });
      break;
    }

    case "provider.reinstated": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "Your provider profile is active again";
      const body = `${paragraph(`Your provider profile is active again, ${name}. You can see matching jobs and send offers.`)}`;
      messages.push({
        template: "provider.reinstated",
        to: email,
        subject: "Your provider profile is active again",
        html: layout(heading, body, { label: "See open jobs", url: `${siteUrl}/provide/jobs` }),
        text: textLayout(heading, `Your provider profile is active again, ${name}.`, {
          label: "See open jobs",
          url: `${siteUrl}/provide/jobs`,
        }),
      });
      break;
    }

    case "provider.removed": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "Your provider application was removed";
      const body = `${paragraph(`We removed your provider application, ${name}.`)}${quote(text("reason"))}${paragraph("Your account still works. You can apply again whenever you are ready.")}`;
      messages.push({
        template: "provider.removed",
        to: email,
        subject: "Your provider application was removed",
        html: layout(heading, body, { label: "Apply again", url: `${siteUrl}/provide/apply` }),
        text: textLayout(heading, `We removed your provider application, ${name}. Reason: ${text("reason")}`, {
          label: "Apply again",
          url: `${siteUrl}/provide/apply`,
        }),
      });
      break;
    }

    case "provider.more_info_requested": {
      const email = text("providerEmail");
      const name = text("providerName");
      if (!email) break;
      const heading = "We need more information";
      const body = `${paragraph(`We are reviewing your application, ${name}, and need a little more information.`)}${quote(text("note"))}${paragraph("Update your profile and reply to the administrator when you are ready.")}`;
      messages.push({
        template: "provider.more_info_requested",
        to: email,
        subject: "More information needed for your provider application",
        html: layout(heading, body, { label: "Update your profile", url: `${siteUrl}/provide` }),
        text: textLayout(heading, `We need a little more information, ${name}. ${text("note")}`, {
          label: "Update your profile",
          url: `${siteUrl}/provide`,
        }),
      });
      break;
    }

    case "job.created": {
      const customerEmail = text("customerEmail");
      const customerName = text("customerName");
      const jobTitle = text("jobTitle");
      const jobId = text("jobId");
      const adminEmail = text("adminEmail");
      const district = text("district");

      if (customerEmail) {
        messages.push(
          ...marketMessage({
            template: "job.created.customer",
            to: customerEmail,
            override: overrides["job.created.customer"] ?? override,
            vars: {
              name: customerName,
              email: customerEmail,
              jobTitle,
              jobId,
              siteUrl,
            },
            heading: "Your job is posted",
            subject: "Your job is posted",
            bodyHtml: `${paragraph(`Thanks, ${customerName}. Your job "${jobTitle}" is live.`)}${paragraph("Approved providers in your area can now send offers. We will email you when one arrives.")}`,
            bodyText: `Your job "${jobTitle}" is live.`,
            cta: { label: "View your job", url: `${siteUrl}/jobs/${jobId}` },
          }),
        );
      }

      if (adminEmail) {
        messages.push(
          ...marketMessage({
            template: "job.created.admin",
            to: adminEmail,
            override: overrides["job.created.admin"] ?? override,
            vars: {
              email: adminEmail,
              customerName,
              jobTitle,
              jobId,
              district,
              siteUrl,
            },
            heading: "New job posted",
            subject: "New job posted",
            bodyHtml: paragraph(`${customerName} posted "${jobTitle}" in ${district}.`),
            bodyText: `${customerName} posted "${jobTitle}" in ${district}.`,
            cta: { label: "View the job", url: `${siteUrl}/admin/jobs` },
          }),
        );
      }
      break;
    }

    case "offer.created": {
      const email = text("customerEmail");
      if (!email) break;
      const providerName = text("providerName");
      const jobTitle = text("jobTitle");
      const jobId = text("jobId");
      messages.push(
        ...marketMessage({
          template: "offer.created",
          to: email,
          override: overrides["offer.created"] ?? override,
          vars: {
            email,
            providerName,
            jobTitle,
            jobId,
            siteUrl,
          },
          heading: "You have a new offer",
          subject: "You have a new offer",
          bodyHtml: `${paragraph(`${providerName} sent an offer for "${jobTitle}".`)}${paragraph("Open the job to read the message, price and timeframe. Contact details stay private until you accept an offer.")}`,
          bodyText: `${providerName} sent an offer for "${jobTitle}".`,
          cta: { label: "View the offer", url: `${siteUrl}/jobs/${jobId}` },
        }),
      );
      break;
    }

    case "offer.accepted": {
      const email = text("providerEmail");
      if (!email) break;
      const providerName = text("providerName");
      const jobTitle = text("jobTitle");
      const jobId = text("jobId");
      messages.push(
        ...marketMessage({
          template: "offer.accepted",
          to: email,
          override: overrides["offer.accepted"] ?? override,
          vars: {
            name: providerName,
            email,
            providerName,
            jobTitle,
            jobId,
            siteUrl,
          },
          heading: "Your offer was accepted",
          subject: "Your offer was accepted",
          bodyHtml: `${paragraph(`Good news, ${providerName}. Your offer for "${jobTitle}" was accepted.`)}${paragraph("Open the job to see the customer's contact details. You can now arrange the work directly.")}`,
          bodyText: `Your offer for "${jobTitle}" was accepted.`,
          cta: { label: "See contact details", url: `${siteUrl}/jobs/${jobId}` },
        }),
      );
      break;
    }

    case "offer.declined": {
      const email = text("providerEmail");
      if (!email) break;
      const jobTitle = text("jobTitle");
      messages.push(
        ...marketMessage({
          template: "offer.declined",
          to: email,
          override: overrides["offer.declined"] ?? override,
          vars: { email, jobTitle, siteUrl },
          heading: "Offer not chosen",
          subject: "Your offer was not chosen",
          bodyHtml: `${paragraph(`The customer chose another offer for "${jobTitle}".`)}${paragraph("There are more jobs on the board. We will keep showing you work that matches your services and areas.")}`,
          bodyText: `The customer chose another offer for "${jobTitle}".`,
          cta: { label: "See open jobs", url: `${siteUrl}/provide/jobs` },
        }),
      );
      break;
    }

    case "job.cancelled": {
      const email = text("providerEmail");
      if (!email) break;
      const jobTitle = text("jobTitle");
      const jobId = text("jobId");
      messages.push(
        ...marketMessage({
          template: "job.cancelled",
          to: email,
          override: overrides["job.cancelled"] ?? override,
          vars: { email, jobTitle, jobId, siteUrl },
          heading: "A job was cancelled",
          subject: "A job you offered on was cancelled",
          bodyHtml: `${paragraph(`The customer cancelled "${jobTitle}".`)}${paragraph("You do not need to do anything. More matching jobs are on the board.")}`,
          bodyText: `The customer cancelled "${jobTitle}".`,
          cta: { label: "See open jobs", url: `${siteUrl}/provide/jobs` },
        }),
      );
      break;
    }

    case "job.completed": {
      const email = text("recipientEmail");
      if (!email) break;
      const jobTitle = text("jobTitle");
      const jobId = text("jobId");
      messages.push(
        ...marketMessage({
          template: "job.completed",
          to: email,
          override: overrides["job.completed"] ?? override,
          vars: { email, jobTitle, jobId, siteUrl },
          heading: "Job marked completed",
          subject: "Job marked completed",
          bodyHtml: `${paragraph(`"${jobTitle}" has been marked completed.`)}${paragraph("Thanks for using Repairs and Other Services.")}`,
          bodyText: `"${jobTitle}" has been marked completed.`,
          cta: { label: "View the job", url: `${siteUrl}/jobs/${jobId}` },
        }),
      );
      break;
    }

    case "job.removed": {
      const email = text("customerEmail");
      if (!email) break;
      const jobTitle = text("jobTitle");
      const reason = text("reason");
      messages.push(
        ...marketMessage({
          template: "job.removed",
          to: email,
          override: overrides["job.removed"] ?? override,
          vars: { email, jobTitle, reason, siteUrl },
          heading: "Your job was removed",
          subject: "Your job was removed",
          bodyHtml: `${paragraph(`Your job "${jobTitle}" was removed by an administrator.`)}${quote(reason)}${paragraph("If you think this was a mistake, contact the administrator.")}`,
          bodyText: `Your job "${jobTitle}" was removed. Reason: ${reason}`,
        }),
      );
      break;
    }

    case "waitlist.joined": {
      const email = text("adminEmail");
      if (!email) break;
      const heading = "New waitlist signup";
      const body = paragraph(`${text("signupEmail")} asked to be told when we reach ${text("postcode")}.`);
      messages.push({
        template: "waitlist.joined",
        to: email,
        subject: "New waitlist signup",
        html: layout(heading, body),
        text: textLayout(heading, `${text("signupEmail")} asked to be told when we reach ${text("postcode")}.`),
      });
      break;
    }

    case "contact.submitted": {
      const email = text("adminEmail");
      if (!email) break;
      const senderName = text("senderName");
      const senderEmail = text("senderEmail");
      const subject = text("subject");
      const message = text("message");
      const heading = "New contact message";
      const summary = `${senderName} (${senderEmail}) sent a message about "${subject}".`;
      const body = `${paragraph(summary)}${quote(message)}${paragraph("Reply directly to the sender to answer.")}`;
      messages.push({
        template: "contact.submitted",
        to: email,
        subject: `Contact message: ${subject}`,
        html: layout(heading, body),
        text: textLayout(heading, `${summary}\n\n${message}\n\nReply directly to the sender to answer.`),
      });
      break;
    }

    case "report.created": {
      const email = text("adminEmail");
      if (!email) break;
      const heading = "New report";
      const body = `${paragraph(`Someone reported a ${text("targetType")}.`)}${quote(text("reason"))}`;
      messages.push({
        template: "report.created",
        to: email,
        subject: "New content report",
        html: layout(heading, body, { label: "Review reports", url: `${siteUrl}/admin/reports` }),
        text: textLayout(heading, `Someone reported a ${text("targetType")}. Reason: ${text("reason")}`, {
          label: "Review reports",
          url: `${siteUrl}/admin/reports`,
        }),
      });
      break;
    }

    default:
      break;
  }

  // Every message carries the event that produced it, so the Resend tags can
  // show which trigger a delivery came from.
  return messages.map((message) => ({ ...message, event: message.event ?? event }));
}
