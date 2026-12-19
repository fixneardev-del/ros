import { describe, expect, it } from "vitest";
import { formatDateTime, formatRelativeTime } from "@/lib/format";

describe("formatDateTime", () => {
  it("shows the date and the time in en-GB style", () => {
    const formatted = formatDateTime("2026-12-19T14:05:00.000Z");
    expect(formatted).toContain("19 Dec 2026");
    expect(formatted).toMatch(/\d{2}:\d{2}/);
  });
});

describe("formatRelativeTime", () => {
  const now = Date.parse("2026-12-19T12:00:00.000Z");

  it("says just now for anything under half a minute", () => {
    expect(formatRelativeTime("2026-12-19T11:59:45.000Z", now)).toBe("just now");
  });

  it("rounds a part of a minute up", () => {
    expect(formatRelativeTime("2026-12-19T11:59:30.000Z", now)).toBe("1 min ago");
  });

  it("counts minutes, hours and days", () => {
    expect(formatRelativeTime("2026-12-19T11:30:00.000Z", now)).toBe("30 min ago");
    expect(formatRelativeTime("2026-12-19T09:00:00.000Z", now)).toBe("3 hours ago");
    expect(formatRelativeTime("2026-12-18T12:00:00.000Z", now)).toBe("1 day ago");
  });

  it("uses the singular for one hour and one day", () => {
    expect(formatRelativeTime("2026-12-19T11:00:00.000Z", now)).toBe("1 hour ago");
    expect(formatRelativeTime("2026-12-17T12:00:00.000Z", now)).toBe("2 days ago");
  });

  it("counts months and years", () => {
    expect(formatRelativeTime("2026-11-19T12:00:00.000Z", now)).toBe("1 month ago");
    expect(formatRelativeTime("2024-12-19T12:00:00.000Z", now)).toBe("2 years ago");
  });

  it("returns nothing for a date it cannot read", () => {
    expect(formatRelativeTime("not a date", now)).toBe("");
  });
});
