/**
 * The streaming ETL + detection pipeline.
 *
 *   raw event  ──▶  validate / clean  ──▶  per-metric anomaly detection  ──▶  processed point
 *
 * Validation forward-fills missing (`null`) and out-of-range values with the
 * last known good reading, marking each repair so the data-quality panel can
 * report completeness and validity. Cleaning happens before detection so that
 * corrupt data never manufactures a false anomaly.
 *
 * `StreamProcessor` keeps the small amount of per-metric state (detector
 * baselines + last good value) needed to process an unbounded stream one event
 * at a time.
 */

import {
  DEFAULT_DETECTOR_CONFIG,
  type DetectionResult,
  type DetectorConfig,
  type DetectorState,
  initDetectorState,
  updateDetector,
} from "./detectors";
import { METRIC_KEYS, METRIC_META, type MetricKey, type RawPoint } from "./types";

export interface CleanMetric {
  raw: number | null;
  value: number;
  imputed: boolean;
  outOfRange: boolean;
  detection: DetectionResult;
}

export interface ProcessedPoint {
  t: number;
  ts: number;
  injectedAnomaly: boolean;
  metrics: Record<MetricKey, CleanMetric>;
  anomalyDetected: boolean;
  qualityIssue: boolean;
}

const INITIAL_LAST_VALUE: Record<MetricKey, number> = {
  latency_ms: 120,
  throughput_rps: 850,
  error_rate: 1,
};

export class StreamProcessor {
  private readonly states: Record<MetricKey, DetectorState>;
  private readonly lastGood: Record<MetricKey, number>;
  private readonly config: DetectorConfig;

  constructor(config: DetectorConfig = DEFAULT_DETECTOR_CONFIG) {
    this.config = config;
    this.states = {
      latency_ms: initDetectorState(),
      throughput_rps: initDetectorState(),
      error_rate: initDetectorState(),
    };
    this.lastGood = { ...INITIAL_LAST_VALUE };
  }

  process(raw: RawPoint): ProcessedPoint {
    const metrics = {} as Record<MetricKey, CleanMetric>;
    let anomalyDetected = false;
    let qualityIssue = false;

    for (const key of METRIC_KEYS) {
      const meta = METRIC_META[key];
      const rawValue = raw.values[key];

      let value: number;
      let imputed = false;
      let outOfRange = false;

      if (rawValue === null || !Number.isFinite(rawValue)) {
        value = this.lastGood[key]; // forward-fill missing
        imputed = true;
      } else if (rawValue < meta.min || rawValue > meta.max) {
        value = this.lastGood[key]; // forward-fill impossible reading
        outOfRange = true;
      } else {
        value = rawValue;
        this.lastGood[key] = rawValue; // update last-known-good
      }

      const detection = updateDetector(this.states[key], value, this.config);
      metrics[key] = { raw: rawValue, value, imputed, outOfRange, detection };

      if (detection.isAnomaly) anomalyDetected = true;
      if (imputed || outOfRange) qualityIssue = true;
    }

    return {
      t: raw.t,
      ts: raw.ts,
      injectedAnomaly: raw.injectedAnomaly,
      metrics,
      anomalyDetected,
      qualityIssue,
    };
  }
}
