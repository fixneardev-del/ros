const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)\S+|(?:\b[a-z0-9-]+\.)+(?:com|co\.uk|org|net|io|me|uk|ly|app|dev)\b/i;

/**
 * A phone number, in the shapes people actually write them.
 *
 * - a country code: `+44 7700 900123`
 * - a national number with its leading zero: `07700 900123`, `02079460958`
 * - a number written in groups: `077 0090 0123`
 *
 * A bare run of digits is not a phone number. An order number, a flat
 * number and a timestamp all look like one to a loose pattern, and the
 * looser pattern this replaced refused a job whose title held any long
 * number at all — a real job, refused for a reason the customer could not
 * understand and could not fix.
 */
const PHONE_RE =
  /(?:\+\d[\d\s().-]{6,}\d)|(?:\b0\d[\d\s().-]{5,}\d)|(?:\b\d{3}[\s.-]\d{3,4}[\s.-]\d{3,4}\b)/;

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
