import { createHash } from "node:crypto";

/**
 * A short, stable digest of a reply.
 *
 * The admin reply is sent with an idempotency key built from it, so the same
 * reply is never sent twice while a different reply is treated as a new
 * message. The digest is short because the provider caps the key length, and
 * it is a digest rather than the text itself so the key never carries the
 * content of the reply.
 */
export function replyDigest(reply: string) {
  return createHash("sha256").update(reply).digest("hex").slice(0, 16);
}
