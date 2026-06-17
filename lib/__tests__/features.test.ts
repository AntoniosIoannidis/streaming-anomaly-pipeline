import { describe, it, expect } from "vitest";
import { mean, std, median, mad, ewmaStep } from "../features";

describe("features", () => {
  it("computes mean, median and std", () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([1, 2, 3])).toBe(2);
    expect(std([2, 2, 2])).toBe(0);
  });

  it("MAD is more robust to outliers than std", () => {
    const base = [10, 10, 11, 9, 10, 10];
    const withOutlier = [...base, 1000];
    expect(mad(withOutlier)).toBeLessThan(std(withOutlier));
  });

  it("ewmaStep initializes then smooths toward new values", () => {
    expect(ewmaStep(null, 5, 0.5)).toBe(5);
    expect(ewmaStep(0, 10, 0.5)).toBe(5);
  });
});
