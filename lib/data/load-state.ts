/**
 * Telling a genuine zero apart from a failed read.
 *
 * The data helpers used to return an empty array or a zero count whenever a
 * query failed, which made a broken connection look exactly like "there is
 * nothing here". A customer saw "No reviews yet" on a page whose reviews
 * simply could not be read, and an admin saw "No users yet" on a database
 * that was down. Both statements were confident and both were wrong.
 *
 * A load that failed has to be able to say so. Every helper returns a
 * `LoadResult`: the data it managed to read, and the error that stopped it.
 *
 * `data` stays non-null so a caller that does not care about the difference
 * keeps working unchanged, and a caller that does care can check `error` and
 * render a failed state instead of an empty one.
 */
export interface LoadResult<T> {
  /** What the read returned. Empty when the read failed. */
  data: T;
  /** Why the read failed, in words a person can read. Null when it worked. */
  error: string | null;
}

/** A read that worked. */
export function loaded<T>(data: T): LoadResult<T> {
  return { data, error: null };
}

/**
 * A read that failed.
 *
 * `fallback` is what the caller sees as data, and it must be an honest empty
 * value — an empty list, a zero count — never a made-up one. The message is
 * written for a person, because it is shown to a person.
 */
export function failed<T>(message: string, fallback: T): LoadResult<T> {
  return { data: fallback, error: message };
}

/**
 * Records a failed read in the server log and returns the safe fallback.
 *
 * The raw message from the database is useful to whoever is on call and is
 * never shown to a visitor; the message that reaches the page is written by
 * the caller.
 */
export function failedWith<T>(
  label: string,
  cause: { message?: string } | null,
  message: string,
  fallback: T,
): LoadResult<T> {
  console.error(`[data] ${label} failed to load:`, cause?.message ?? cause);
  return failed(message, fallback);
}
