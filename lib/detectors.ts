/**
 * Online anomaly detection for a single metric stream.
 *
 * Two complementary detectors run in an ensemble:
 *
 *   - Robust z-score (MAD): z = 0.6745·(x − median) / MAD over a rolling window.
 *     Median/MAD are outlier-resistant, so a few spikes don't poison the baseline.
 *   - EWMA control chart: an exponentially weighted centerline with a control
 *     band of k·σ (rolling standard deviation). Catches sustained drift the
 *     robust detector can be slow on.
 *
 * Detected anomalies are excluded from the rolling baseline so a spike doesn't
 * contaminate future detection. The ensemble flags a point if either detector
 * fires (favouring recall — see the scored precision/recall in the dashboard).
 */

import { ewmaStep, mad, median, std } from "./features";

export interface DetectorConfig {
  /** Rolling window size for the robust baseline and control band. */
  window: number;
  /** Robust z-score threshold (|z| above this is anomalous). */
  madThreshold: number;
  /** EWMA smoothing factor in (0, 1]. */
  ewmaAlpha: number;
  /** Control-band width in standard deviations. */
  ewmaK: number;
  /** Points to observe before the detector starts flagging. */
  warmup: number;
}

export const DEFAULT_DETECTOR_CONFIG: DetectorConfig = {
  window: 40,
  madThreshold: 3.5,
  ewmaAlpha: 0.15,
  ewmaK: 3,
  warmup: 12,
};

export interface DetectorState {
  window: number[];
  count: number;
  ewmaMean: number | null;
}

export interface DetectionResult {
  value: number;
  robustZ: number;
  madFlag: boolean;
  ewmaFlag: boolean;
  ewmaMean: number;
  ewmaUpper: number;
  ewmaLower: number;
  isAnomaly: boolean;
}

export function initDetectorState(): DetectorState {
  return { window: [], count: 0, ewmaMean: null };
}

export function updateDetector(
  state: DetectorState,
  value: number,
  config: DetectorConfig = DEFAULT_DETECTOR_CONFIG,
): DetectionResult {
  const warm =
    state.count >= config.warmup && state.window.length >= Math.min(config.warmup, 5);

  const med = state.window.length > 0 ? median(state.window) : value;
  const madVal = state.window.length > 0 ? mad(state.window, med) : 0;
  const sd = state.window.length > 0 ? std(state.window) : 0;
  const ewmaMean = state.ewmaMean ?? value;
  const band = config.ewmaK * sd;

  const robustZ = madVal > 1e-9 ? (0.6745 * (value - med)) / madVal : 0;
  const madFlag = warm && madVal > 1e-9 && Math.abs(robustZ) > config.madThreshold;
  const ewmaFlag = warm && band > 1e-9 && Math.abs(value - ewmaMean) > band;
  const isAnomaly = madFlag || ewmaFlag;

  // Update the baseline with normal points only.
  if (!isAnomaly) {
    state.window.push(value);
    if (state.window.length > config.window) state.window.shift();
    state.ewmaMean = ewmaStep(state.ewmaMean, value, config.ewmaAlpha);
  }
  state.count += 1;

  return {
    value,
    robustZ: round(robustZ),
    madFlag,
    ewmaFlag,
    ewmaMean: round(ewmaMean),
    ewmaUpper: round(ewmaMean + band),
    ewmaLower: round(ewmaMean - band),
    isAnomaly,
  };
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}
