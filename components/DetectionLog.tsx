"use client";

import type { ProcessedPoint } from "@/lib/pipeline";
import { METRIC_KEYS, METRIC_META } from "@/lib/types";

interface Props {
  points: ProcessedPoint[];
}

const MAX_ROWS = 9;

export function DetectionLog({ points }: Props) {
  const rows = points
    .filter((p) => p.anomalyDetected)
    .slice(-MAX_ROWS)
    .reverse();

  return (
    <section className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/40">
      <header className="border-b border-zinc-800 px-4 py-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Detection log
        </h3>
      </header>
      <div className="flex flex-col divide-y divide-zinc-800/70">
        {rows.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-zinc-600">
            No anomalies detected yet.
          </p>
        )}
        {rows.map((point) => {
          const flagged = METRIC_KEYS.filter(
            (k) => point.metrics[k].detection.isAnomaly,
          );
          const peakZ = Math.max(
            ...flagged.map((k) => Math.abs(point.metrics[k].detection.robustZ)),
          );
          return (
            <div
              key={point.t}
              className="flex items-center gap-3 px-4 py-2 text-xs"
            >
              <span className="w-12 shrink-0 tabular-nums text-zinc-500">
                t={point.t}
              </span>
              <div className="flex flex-1 flex-wrap gap-1">
                {flagged.map((k) => (
                  <span
                    key={k}
                    className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-300"
                  >
                    {METRIC_META[k].label}
                  </span>
                ))}
              </div>
              <span className="shrink-0 tabular-nums text-zinc-500">
                z={peakZ.toFixed(1)}
              </span>
              <span
                className={`w-8 shrink-0 text-right text-[10px] font-medium ${
                  point.injectedAnomaly ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {point.injectedAnomaly ? "TP" : "FP"}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
