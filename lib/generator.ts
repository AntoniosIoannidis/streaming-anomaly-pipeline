/**
 * Synthetic telemetry generator for a fictional production API service.
 *
 * Each metric is a sum of: a daily seasonal cycle, a slow trend, and Gaussian
 * noise. On top of that the generator injects two distinct kinds of problems
 * so the downstream pipeline has something real to do:
 *
 *   1. Behavioural anomalies — large spikes/dips (latency up, throughput down,
 *      errors up). These are labelled (`injectedAnomaly`) so detector accuracy
 *      can be scored.
 *   2. Data-quality issues — missing (`null`) or out-of-range values, which the
 *      validation stage must catch and repair. These are NOT anomalies.
 *
 * Generation is a pure function of the tick index, so the stream is fully
 * reproducible and the API route can stay stateless.
 */

import { seededRng, gaussian } from "./prng";
import { METRIC_KEYS, type MetricKey, type RawPoint } from "./types";

const DAY_TICKS = 240;
const EPOCH = 1_700_000_000_000; // fixed base time so timestamps are reproducible
const TICK_MS = 1000;

export interface GeneratorConfig {
  seed?: number;
  anomalyRate?: number;
  nullRate?: number;
  outOfRangeRate?: number;
}

interface Baselines {
  base: number;
  amp: number;
  phase: number;
  trend: number;
  noise: number;
}

const BASELINES: Record<MetricKey, Baselines> = {
  latency_ms: { base: 120, amp: 35, phase: 0, trend: 0.012, noise: 6 },
  throughput_rps: { base: 850, amp: 220, phase: Math.PI / 3, trend: 0.02, noise: 24 },
  error_rate: { base: 0.9, amp: 0.5, phase: Math.PI, trend: 0.0008, noise: 0.12 },
};

function seasonal(tick: number, b: Baselines): number {
  return (
    b.base +
    b.amp * Math.sin((2 * Math.PI * tick) / DAY_TICKS + b.phase) +
    b.trend * tick
  );
}

export function generatePoint(
  tick: number,
  config: GeneratorConfig = {},
): RawPoint {
  const seed = config.seed ?? 1337;
  const anomalyRate = config.anomalyRate ?? 0.04;
  const nullRate = config.nullRate ?? 0.012;
  const outOfRangeRate = config.outOfRangeRate ?? 0.012;

  const rng = seededRng(seed, tick);

  // Clean signal per metric.
  const clean: Record<MetricKey, number> = {
    latency_ms: Math.max(1, seasonal(tick, BASELINES.latency_ms) + gaussian(rng, 0, BASELINES.latency_ms.noise)),
    throughput_rps: Math.max(1, seasonal(tick, BASELINES.throughput_rps) + gaussian(rng, 0, BASELINES.throughput_rps.noise)),
    error_rate: Math.max(0, seasonal(tick, BASELINES.error_rate) + gaussian(rng, 0, BASELINES.error_rate.noise)),
  };

  // 1. Behavioural anomaly (correlated spike across metrics).
  const injectedAnomaly = rng() < anomalyRate;
  if (injectedAnomaly) {
    const severity = 2.6 + rng() * 2.2;
    clean.latency_ms *= severity;
    clean.throughput_rps *= 0.35 + rng() * 0.25;
    clean.error_rate += 3 + rng() * 6;
  }

  // 2. Data-quality corruption applied to a single metric (not an anomaly).
  const values: Record<MetricKey, number | null> = { ...clean };
  if (rng() < nullRate) {
    const key = METRIC_KEYS[Math.floor(rng() * METRIC_KEYS.length)];
    values[key] = null; // missing value
  } else if (rng() < outOfRangeRate) {
    const key = METRIC_KEYS[Math.floor(rng() * METRIC_KEYS.length)];
    values[key] = rng() < 0.5 ? -Math.abs(clean[key]) : clean[key] * 1000; // impossible value
  }

  return {
    t: tick,
    ts: EPOCH + tick * TICK_MS,
    values,
    injectedAnomaly,
  };
}

/** Generate a contiguous batch of points for ticks [from, from + count). */
export function generateBatch(
  from: number,
  count: number,
  config?: GeneratorConfig,
): RawPoint[] {
  const points: RawPoint[] = [];
  for (let i = 0; i < count; i++) {
    points.push(generatePoint(from + i, config));
  }
  return points;
}
