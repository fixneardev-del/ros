import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/csv";

describe("csvCell", () => {
  it("quotes every value", () => {
    expect(csvCell("G12")).toBe('"G12"');
    expect(csvCell(12)).toBe('"12"');
  });

  it("turns null and undefined into an empty cell", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  it("doubles a quote inside the value", () => {
    expect(csvCell('the "best" repair')).toBe('"the ""best"" repair"');
  });

  it("keeps a comma or a newline inside the quoted cell", () => {
    expect(csvCell("Plumbing, heating")).toBe('"Plumbing, heating"');
    expect(csvCell("line one\nline two")).toBe('"line one\nline two"');
  });

  it("marks a value that would be read as a formula as text", () => {
    expect(csvCell("=1+1")).toBe(`"'=1+1"`);
    expect(csvCell("+1")).toBe(`"'+1"`);
    expect(csvCell("-1")).toBe(`"'-1"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(csvCell('=HYPERLINK("https://example.invalid","x")')).toBe(
      `"'=HYPERLINK(""https://example.invalid"",""x"")"`,
    );
  });

  it("marks a formula even when the value starts with a space", () => {
    expect(csvCell(" =1+1")).toBe(`"' =1+1"`);
  });

  it("leaves an ordinary value alone", () => {
    expect(csvCell("£120")).toBe('"£120"');
    expect(csvCell("a-b")).toBe('"a-b"');
  });

  it("writes a number as a number, even a negative one", () => {
    expect(csvCell(-12050)).toBe('"-12050"');
  });
});

describe("toCsv", () => {
  it("writes one row per line with CRLF endings", () => {
    expect(toCsv([["a", "b"], ["c", "d"]])).toBe('"a","b"\r\n"c","d"');
  });

  it("writes the header row first", () => {
    expect(toCsv([["id", "name"], ["1", "Ada"]])).toBe(
      '"id","name"\r\n"1","Ada"',
    );
  });

  it("keeps a value that contains a newline on one row", () => {
    expect(toCsv([["note"], ["two\nlines"]])).toBe('"note"\r\n"two\nlines"');
  });

  it("writes nothing for no rows", () => {
    expect(toCsv([])).toBe("");
  });
});
