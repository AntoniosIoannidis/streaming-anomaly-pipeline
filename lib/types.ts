/** The metrics emitted by the synthetic telemetry stream. */
export type MetricKey = "latency_ms" | "throughput_rps" | "error_rate";

export const METRIC_KEYS: MetricKey[] = [
  "latency_ms",
  "throughput_rps",
  "error_rate",
];

export interface MetricMeta {
  key: MetricKey;
  label: string;
  unit: string;
  /** Plausible operating range used by the validation stage. */
  min: number;
  max: number;
  /** A larger value is worse for latency/error_rate, better for throughput. */
  higherIsWorse: boolean;
}

export const METRIC_META: Record<MetricKey, MetricMeta> = {
  latency_ms: {
    key: "latency_ms",
    label: "p95 latency",
    unit: "ms",
    min: 0,
    max: 5000,
    higherIsWorse: true,
  },
  throughput_rps: {
    key: "throughput_rps",
    label: "throughput",
    unit: "rps",
    min: 0,
    max: 100000,
    higherIsWorse: false,
  },
  error_rate: {
    key: "error_rate",
    label: "error rate",
    unit: "%",
    min: 0,
    max: 100,
    higherIsWorse: true,
  },
};

/**
 * A raw event off the wire. Values may be `null` (missing) or out of range —
 * the validation stage of the pipeline is responsible for cleaning them.
 */
export interface RawPoint {
  t: number;
  ts: number;
  values: Record<MetricKey, number | null>;
  /** Ground-truth label for a true behavioural anomaly (for scoring detectors). */
  injectedAnomaly: boolean;
}
