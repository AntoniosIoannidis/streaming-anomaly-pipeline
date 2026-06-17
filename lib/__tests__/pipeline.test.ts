import { describe, it, expect } from "vitest";
import { generateBatch, generatePoint } from "../generator";
import { StreamProcessor } from "../pipeline";
import { computeQuality, scoreDetections } from "../quality";
import { METRIC_KEYS } from "../types";

describe("generator", () => {
  it("is deterministic per tick", () => {
    expect(generatePoint(123)).toEqual(generatePoint(123));
  });

  it("returns contiguous ticks in a batch", () => {
    const batch = generateBatch(10, 5);
    expect(batch.map((p) => p.t)).toEqual([10, 11, 12, 13, 14]);
  });
});

describe("pipeline + quality", () => {
  it("cleans corrupt data so every output value is finite", () => {
    const processor = new StreamProcessor();
    const processed = generateBatch(0, 400).map((p) => processor.process(p));
    const quality = computeQuality(processed);

    expect(quality.completeness).toBeGreaterThan(0.9);
    expect(quality.completeness).toBeLessThanOrEqual(1);
    expect(quality.validity).toBeLessThanOrEqual(1);

    for (const point of processed) {
      for (const key of METRIC_KEYS) {
        expect(Number.isFinite(point.metrics[key].value)).toBe(true);
      }
    }
  });

  it("recovers most injected anomalies (recall > 0.5)", () => {
    const processor = new StreamProcessor();
    const processed = generateBatch(0, 800).map((p) => processor.process(p));
    const score = scoreDetections(processed);

    expect(score.truePositives + score.falseNegatives).toBeGreaterThan(0);
    expect(score.recall).toBeGreaterThan(0.5);
  });
});
