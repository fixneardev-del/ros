import { describe, expect, it, vi } from "vitest";
import { failed, failedWith, loaded } from "@/lib/data/load-state";

describe("loaded", () => {
  it("carries the data and no error", () => {
    expect(loaded([1, 2])).toEqual({ data: [1, 2], error: null });
  });

  it("keeps a genuine zero as data", () => {
    expect(loaded(0)).toEqual({ data: 0, error: null });
  });
});

describe("failed", () => {
  it("carries the message and the honest fallback", () => {
    expect(failed("The list could not be loaded.", [])).toEqual({
      data: [],
      error: "The list could not be loaded.",
    });
  });
});

describe("failedWith", () => {
  it("returns the fallback and the message", () => {
    expect(failedWith("admin jobs", { message: "boom" }, "Could not load.", [])).toEqual({
      data: [],
      error: "Could not load.",
    });
  });

  it("logs the raw cause for whoever is on call", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    failedWith("admin jobs", { message: "boom" }, "Could not load.", []);

    expect(error).toHaveBeenCalledWith(
      "[data] admin jobs failed to load:",
      "boom",
    );
    error.mockRestore();
  });

  it("copes with no cause at all", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = failedWith("admin jobs", null, "Could not load.", 0);

    expect(result.error).toBe("Could not load.");
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
