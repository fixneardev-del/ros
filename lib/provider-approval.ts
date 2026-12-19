/**
 * What "approved" means on ROS, in one place.
 *
 * The site used to say "Verified" about providers whose application had
 * simply been read by an admin. Nothing was verified: no qualification was
 * checked, no insurance was confirmed, no identity was checked. The public
 * provider profile already said so plainly, but the marketing pages, the
 * search results and the job pages said the opposite, on the same site,
 * about the same providers.
 *
 * These are the sentences the site uses to be accurate:
 *
 * - An approved provider has had their **application reviewed**.
 * - Qualifications, insurance and identity are the provider's **own
 *   declaration**, and ROS does not verify them.
 *
 * Every page that mentions approval uses one of these, so the wording
 * cannot drift apart again.
 */

/** What approval actually is. */
export const APPROVAL_MEANING =
  "Approved means ROS has reviewed the application: the profile is complete, the services and areas are listed, and there is at least one photo of the work. It is not a check on qualifications, insurance or identity.";

/** What the provider has declared about themselves. */
export const DECLARATION_MEANING =
  "Everything a provider tells ROS about their qualifications, insurance or checks is their own declaration. ROS does not verify it.";

/** A short label for the providers a customer can see. */
export const REVIEWED_PROVIDERS = "providers ROS has reviewed";

/** The badge on a provider whose application has been reviewed. */
export const REVIEWED_BADGE = "Application reviewed by ROS";

/** The headline on the trust section of the landing page. */
export const TRUST_HEADLINE = "Reviewed by ROS, declared by the provider";
