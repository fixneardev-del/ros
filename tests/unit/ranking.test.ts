import { describe, expect, it } from "vitest";
import {
  MARKETPLACE_PRIOR,
  RANKING_EXPLANATION,
  rankProviders,
  weightedRating,
} from "@/lib/ranking";

describe("weightedRating", () => {
  it("puts a provider with no reviews on the marketplace average", () => {
    expect(weightedRating({ average: null, count: 0 })).toBe(MARKETPLACE_PRIOR);
  });

  it("puts a provider with no reviews on the same score as the average", () => {
    expect(weightedRating({ average: 4, count: 0 })).toBe(MARKETPLACE_PRIOR);
  });

  it("moves a provider with good reviews above the marketplace average", () => {
    const score = weightedRating({ average: 5, count: 10 });
    expect(score).toBeGreaterThan(MARKETPLACE_PRIOR);
  });

  it("does not let a single perfect review beat many good ones", () => {
    const oneReview = weightedRating({ average: 5, count: 1 });
    const manyReviews = weightedRating({ average: 4.8, count: 20 });

    expect(manyReviews).toBeGreaterThan(oneReview);
  });

  it("keeps a provider with poor reviews below the marketplace average", () => {
    const score = weightedRating({ average: 2, count: 5 });
    expect(score).toBeLessThan(MARKETPLACE_PRIOR);
  });

  it("moves towards the real average as reviews pile up", () => {
    const score = weightedRating({ average: 5, count: 100 });
    expect(score).toBeGreaterThan(4.8);
    expect(score).toBeLessThan(5);
  });
});

describe("rankProviders", () => {
  const providers = [
    { user_id: "a", display_name: "A" },
    { user_id: "b", display_name: "B" },
    { user_id: "c", display_name: "C" },
  ];

  it("puts the best reviewed provider first", () => {
    const ratings = new Map([
      ["a", { average: 3.2, count: 6 }],
      ["b", { average: 4.9, count: 12 }],
      ["c", { average: null, count: 0 }],
    ]);

    const ranked = rankProviders(providers, ratings);

    // b has the strongest reviews, so it is first. c has no reviews and sits
    // on the marketplace average. a has poor reviews, so it falls below the
    // average even though it has some reviews.
    expect(ranked.map((provider) => provider.user_id)).toEqual(["b", "c", "a"]);
  });

  it("puts a well reviewed provider above an unrated one", () => {
    const ratings = new Map([
      ["a", { average: 4.6, count: 8 }],
      ["b", { average: null, count: 0 }],
    ]);

    const ranked = rankProviders(providers, ratings);
    expect(ranked.map((provider) => provider.user_id)).toEqual(["a", "b", "c"]);
  });

  it("breaks a tie on score with the number of reviews", () => {
    const ratings = new Map([
      ["a", { average: 4.5, count: 2 }],
      ["b", { average: 4.5, count: 9 }],
    ]);

    const ranked = rankProviders(providers, ratings);
    expect(ranked.map((provider) => provider.user_id)).toEqual(["b", "a", "c"]);
  });

  it("falls back to the name so the order never changes between visits", () => {
    const ranked = rankProviders(providers, new Map());
    expect(ranked.map((provider) => provider.user_id)).toEqual(["a", "b", "c"]);
  });

  it("does not change the list it was given", () => {
    const ratings = new Map([["c", { average: 5, count: 9 }]]);
    const original = [...providers];
    rankProviders(providers, ratings);
    expect(providers).toEqual(original);
  });
});

describe("the ranking explanation", () => {
  it("says how the order works in plain words", () => {
    expect(RANKING_EXPLANATION).toMatch(/review score/i);
    expect(RANKING_EXPLANATION).toMatch(/no reviews yet/i);
  });
});
