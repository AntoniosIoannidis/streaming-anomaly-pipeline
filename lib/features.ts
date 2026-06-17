/**
 * Small, pure statistical primitives used by the feature-engineering and
 * anomaly-detection stages. Kept dependency-free and individually unit-tested.
 */

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

export function std(values: number[], precomputedMean?: number): number {
  if (values.length === 0) return 0;
  const m = precomputedMean ?? mean(values);
  let acc = 0;
  for (const v of values) acc += (v - m) * (v - m);
  return Math.sqrt(acc / values.length);
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** Median Absolute Deviation — a robust (outlier-resistant) spread estimate. */
export function mad(values: number[], precomputedMedian?: number): number {
  if (values.length === 0) return 0;
  const med = precomputedMedian ?? median(values);
  const deviations = values.map((v) => Math.abs(v - med));
  return median(deviations);
}

/** Exponentially weighted moving average step. */
export function ewmaStep(
  previous: number | null,
  value: number,
  alpha: number,
): number {
  return previous === null ? value : previous + alpha * (value - previous);
}
