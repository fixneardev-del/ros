/**
 * CSV building.
 *
 * Every export on the site is a CSV, and every CSV has to survive a value
 * that contains a quote, a comma or a newline. The rules are small and the
 * same for every export, so they live in one place rather than being copied
 * into each route.
 *
 * The values in these exports are written by people: a job title, a
 * cancellation reason, a waitlist request, a provider's display name. A cell
 * that begins with `=`, `+`, `-` or `@` is a formula to Excel and to Google
 * Sheets, so a value like `=HYPERLINK("https://example.invalid","click")`
 * would run on the administrator's machine when the export is opened. Quoting
 * the cell does not stop that: a quoted cell whose text starts with `=` is
 * still a formula.
 *
 * So a value that would be read as a formula is marked as text with a leading
 * apostrophe, which Excel hides and every other spreadsheet reads as part of
 * the cell.
 */

/** Characters that make a spreadsheet read a cell as a formula. */
const FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"];

/**
 * True when a cell would be read as a formula.
 *
 * Leading whitespace does not save a value: Excel ignores it and then reads
 * the rest as a formula, so the check looks past spaces and tabs.
 */
function looksLikeFormula(text: string) {
  const trimmed = text.replace(/^[\s]+/, "");
  return FORMULA_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

/** One cell, quoted, with any quote inside it doubled. */
export function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  // A number is written as a number, even a negative one, so it is left
  // alone. Only text can carry a formula.
  const safe =
    typeof value === "number" || !looksLikeFormula(text) ? text : `'${text}`;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Rows to a CSV document. */
export function toCsv(rows: Array<Array<unknown>>) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
