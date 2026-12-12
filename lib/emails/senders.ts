/**
 * Approved sender identities for outbound mail.
 *
 * These addresses must be on a domain verified in Resend. The admin can pick
 * which identity to use for marketing and for customised auth messages.
 */

export type SenderIdentity = {
  key: string;
  label: string;
  email: string;
  name: string;
  from: string;
};

export const SENDER_IDENTITIES: SenderIdentity[] = [
  {
    key: "info",
    label: "Info",
    email: "info@hireros.com",
    name: "Repairs and Other Services",
    from: "Repairs and Other Services <info@hireros.com>",
  },
  {
    key: "support",
    label: "Support",
    email: "support@hireros.com",
    name: "Repairs and Other Services Support",
    from: "Repairs and Other Services Support <support@hireros.com>",
  },
];

export function getSenderIdentities() {
  return SENDER_IDENTITIES;
}

export function getSenderByEmail(email: string | null | undefined) {
  const normalised = email?.trim().toLowerCase();
  if (!normalised) return null;
  return SENDER_IDENTITIES.find((sender) => sender.email === normalised) ?? null;
}

export function isAllowedSenderEmail(email: string | null | undefined) {
  return getSenderByEmail(email) !== null;
}

export function formatSender(email: string, name?: string | null) {
  const safeName = (name ?? "").trim() || "Repairs and Other Services";
  return `${safeName} <${email.trim().toLowerCase()}>`;
}

export function resolveSender(
  email: string | null | undefined,
  fallbackEmail = "info@hireros.com",
) {
  const allowed = getSenderByEmail(email) ?? getSenderByEmail(fallbackEmail) ?? SENDER_IDENTITIES[0];
  return allowed;
}
