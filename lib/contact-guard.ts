const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)\S+|(?:\b[a-z0-9-]+\.)+(?:com|co\.uk|org|net|io|me|uk|ly|app|dev)\b/i;
// Catches common phone formats (+44..., 07..., spaced/dashed numbers) while
// ignoring short numbers like quantities.
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/;

export const CONTACT_DETAILS_MESSAGE =
  "Please keep contact and booking arrangements on Repairs and Other Services. Phone numbers and off-platform contact details cannot be shared here.";

export function containsContactDetails(value: string): boolean {
  const text = value.trim();
  if (!text) return false;
  return EMAIL_RE.test(text) || URL_RE.test(text) || PHONE_RE.test(text);
}

export function assertNoContactDetails(value: string, message = CONTACT_DETAILS_MESSAGE) {
  return containsContactDetails(value) ? message : null;
}
