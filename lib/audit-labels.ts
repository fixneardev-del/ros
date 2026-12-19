/**
 * What the audit trail says in words.
 *
 * The trail stores an action and an entity as machine strings — "provider.approved",
 * "site_setting". Those are fine for the database and useless to a person
 * reading a log. The labels live here, in one place, so the page and the CSV
 * export describe the same event the same way.
 *
 * The map covers every action the application actually writes. An action that
 * is not listed still renders — it falls back to a readable form of the
 * string — so a new action is never invisible, but it is worth adding here.
 */

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  // Providers
  "provider.applied": "A provider applied",
  "provider.approved": "Approved a provider",
  "provider.rejected": "Did not approve a provider",
  "provider.more_info_requested": "Asked a provider for more information",
  "provider.suspended": "Suspended a provider",
  "provider.reinstated": "Reinstated a provider",
  "provider.removed": "Removed a provider",
  "provider.updated": "Edited a provider profile",
  "provider.photo_added": "Added a provider photo",
  "provider.photo_updated": "Changed a provider photo",
  "provider.photo_removed": "Removed a provider photo",

  // Jobs
  "job.created": "Posted a job",
  "job.updated": "Edited a job",
  "job.closed": "Closed a job",
  "job.completed": "Marked a job complete",
  "job.completion_requested": "Asked for a job to be marked complete",
  "job.removed": "Removed a job",
  "job.photo_removed": "Removed a job photo",

  // Offers
  "offer.created": "Sent an offer",
  "offer.updated": "Edited an offer",
  "offer.accepted": "Accepted an offer",
  "offer.declined": "Declined an offer",
  "offer.withdrawn": "Withdrew an offer",
  "offer.removed": "Removed an offer",

  // Reports
  "report.created": "Reported something",
  "report.reviewed": "Reviewed a report",
  "report.dismissed": "Dismissed a report",

  // Reviews
  "review.created": "Left a review",

  // Community
  "community.post.created": "Posted to the community",
  "community.post.hidden": "Hid a community post",
  "community.post.shown": "Made a community post visible again",
  "community.post.pinned": "Pinned a community post",
  "community.post.unpinned": "Unpinned a community post",
  "community.post.deleted": "Deleted a community post",

  // Settings, categories and areas
  "setting.updated": "Changed a public setting",
  "category.created": "Added a service category",
  "category.updated": "Changed a service category",
  "category.reordered": "Reordered the service categories",
  "category.activated": "Turned a service category on",
  "category.deactivated": "Turned a service category off",
  "district.created": "Added a pilot area",
  "district.updated": "Changed a pilot area",
  "district.enabled": "Turned a pilot area on",
  "district.disabled": "Turned a pilot area off",

  // People
  "user.suspended": "Suspended an account",
  "user.unsuspended": "Reinstated an account",

  // Support inbox
  "contact_message.closed": "Closed a support message",
  "contact_message.replied": "Replied to a support message",
};

/** The entity types the trail records, in the words a person would use. */
export const AUDIT_ENTITY_LABELS: Record<string, string> = {
  provider: "Provider",
  job: "Job",
  offer: "Offer",
  report: "Report",
  review: "Review",
  user: "Account",
  category: "Service category",
  location: "Pilot area",
  site_setting: "Public setting",
  community_post: "Community post",
  contact_message: "Support message",
};

/**
 * The action in words.
 *
 * An action that is not in the map still gets a readable label: the dots
 * become spaces and the words are capitalised. It is not as good as a written
 * label, but the trail is never blank.
 */
export function auditActionLabel(action: string) {
  const known = AUDIT_ACTION_LABELS[action];
  if (known) return known;

  const fallback = action.replace(/[._]/g, " ").trim();
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}

/** The entity in words. */
export function auditEntityLabel(entityType: string) {
  const known = AUDIT_ENTITY_LABELS[entityType];
  if (known) return known;

  const fallback = entityType.replace(/[._]/g, " ").trim();
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}

/**
 * A direct route to the record an entry is about.
 *
 * An entry that names a record should open that record. Without this the
 * trail was a list of descriptions with no way to act on any of them.
 * Returns null when there is no page for that kind of record, and the link
 * is then simply not shown.
 */
export function auditEntityHref(
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown> | null,
): string | null {
  if (!entityId) return null;

  switch (entityType) {
    case "provider":
      return `/admin/providers/${entityId}`;
    case "job":
      return `/jobs/${entityId}`;
    case "user":
      return "/admin/users";
    case "category":
      return "/admin/categories";
    case "location":
      return "/admin/pilot-area";
    case "site_setting":
      return "/admin/settings";
    case "community_post":
      return "/community";
    case "report":
      return "/admin/reports";
    case "offer":
      return "/admin/offers";
    case "contact_message":
      return "/admin/messages";
    case "review": {
      const jobId = metadata?.job_id;
      return typeof jobId === "string" && jobId ? `/jobs/${jobId}` : null;
    }
    default:
      return null;
  }
}

/**
 * The extra detail an entry carries, as a sentence.
 *
 * The metadata is written by the action that caused the event, so the keys
 * it uses are small and fixed. Anything that is not one of them is left out
 * rather than shown raw.
 */
export function auditDetails(metadata: Record<string, unknown> | null | undefined) {
  const details: string[] = [];
  if (!metadata) return details;

  if (typeof metadata.label === "string") details.push(metadata.label);
  if (typeof metadata.status === "string") details.push(`status set to ${metadata.status}`);
  if (typeof metadata.reason === "string") details.push(metadata.reason);
  if (typeof metadata.rating === "number") details.push(`${metadata.rating} out of 5`);
  if (typeof metadata.job_id === "string") details.push(`job ${metadata.job_id.slice(0, 8)}`);
  if (typeof metadata.extraChecksConfirmed === "boolean") {
    details.push(metadata.extraChecksConfirmed ? "extra evidence confirmed" : "extra evidence not confirmed");
  }

  return details;
}
