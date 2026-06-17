import { describe, it, expect } from "vitest";
import {
  DEFAULT_DETECTOR_CONFIG,
  initDetectorState,
  updateDetector,
} from "../detectors";

const cfg = DEFAULT_DETECTOR_CONFIG;

describe("anomaly detectors", () => {
  it("does not flag a stable, noisy stream", () => {
    const state = initDetectorState();
    let flagged = 0;
    for (let i = 0; i < 80; i++) {
      const r = updateDetector(state, 100 + Math.sin(i / 5) * 2, cfg);
      if (r.isAnomaly) flagged += 1;
    }
    expect(flagged).toBe(0);
  });

  it("flags a large spike after warmup", () => {
    const state = initDetectorState();
    for (let i = 0; i < 60; i++) {
      updateDetector(state, 100 + Math.sin(i / 4) * 3, cfg);
    }
    const r = updateDetector(state, 400, cfg);
    expect(r.isAnomaly).toBe(true);
    expect(Math.abs(r.robustZ)).toBeGreaterThan(cfg.madThreshold);
  });

  it("excludes detected anomalies from the rolling baseline", () => {
    const state = initDetectorState();
    for (let i = 0; i < 60; i++) {
      updateDetector(state, 100 + Math.sin(i / 4) * 3, cfg);
    }
    const r = updateDetector(state, 5000, cfg);
    expect(r.isAnomaly).toBe(true);
    expect(Math.max(...state.window)).toBeLessThan(1000); // spike not absorbed
  });
});
