/**
 * Observability over a window of processed points:
 *   - data-quality metrics (completeness, validity), and
 *   - detector accuracy scored against the injected ground-truth labels
 *     (precision / recall / F1).
 */

import { METRIC_KEYS } from "./types";
import type { ProcessedPoint } from "./pipeline";

export interface QualityReport {
  windowSize: number;
  imputed: number;
  outOfRange: number;
  /** Fraction of metric readings that were present. */
  completeness: number;
  /** Fraction of metric readings that were in range. */
  validity: number;
}

export interface DetectionScore {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number;
  recall: number;
  f1: number;
}

export function computeQuality(points: ProcessedPoint[]): QualityReport {
  const readings = points.length * METRIC_KEYS.length;
  let imputed = 0;
  let outOfRange = 0;

  for (const point of points) {
    for (const key of METRIC_KEYS) {
      const metric = point.metrics[key];
      if (metric.imputed) imputed += 1;
      if (metric.outOfRange) outOfRange += 1;
    }
  }

  return {
    windowSize: points.length,
    imputed,
    outOfRange,
    completeness: readings === 0 ? 1 : 1 - imputed / readings,
    validity: readings === 0 ? 1 : 1 - outOfRange / readings,
  };
}

export function scoreDetections(points: ProcessedPoint[]): DetectionScore {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;

  for (const point of points) {
    const actual = point.injectedAnomaly;
    const predicted = point.anomalyDetected;
    if (actual && predicted) tp += 1;
    else if (!actual && predicted) fp += 1;
    else if (actual && !predicted) fn += 1;
    else tn += 1;
  }

  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  const f1 =
    precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  return {
    truePositives: tp,
    falsePositives: fp,
    falseNegatives: fn,
    trueNegatives: tn,
    precision,
    recall,
    f1,
  };
}
