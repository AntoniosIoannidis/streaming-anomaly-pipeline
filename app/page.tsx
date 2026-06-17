"use client";

import { useMemo, useState } from "react";
import { useStream } from "@/lib/useStream";
import { METRIC_KEYS, METRIC_META, type MetricKey } from "@/lib/types";
import { KpiCard } from "@/components/KpiCard";
import { TimeSeriesChart } from "@/components/TimeSeriesChart";
import { QualityPanel } from "@/components/QualityPanel";
import { DetectionLog } from "@/components/DetectionLog";

const REPO_URL =
  "https://github.com/AntoniosIoannidis/streaming-anomaly-pipeline";

const SPEEDS: { label: string; ms: number }[] = [
  { label: "0.8×", ms: 1200 },
  { label: "1×", ms: 700 },
  { label: "2×", ms: 300 },
];

export default function Page() {
  const {
    points,
    quality,
    score,
    running,
    intervalMs,
    totalProcessed,
    ready,
    setRunning,
    setIntervalMs,
    reset,
  } = useStream();

  const [metric, setMetric] = useState<MetricKey>("latency_ms");
  const last = points[points.length - 1];

  const seriesByMetric = useMemo(() => {
    const out = {} as Record<MetricKey, number[]>;
    for (const key of METRIC_KEYS) {
      out[key] = points.slice(-48).map((p) => p.metrics[key].value);
    }
    return out;
  }, [points]);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12h4l3 8 4-16 3 8h4" />
              </svg>
            </span>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Streaming Anomaly Pipeline
            </h1>
            <LiveDot live={running && ready} />
          </div>
          <p className="max-w-2xl text-sm text-zinc-400">
            Synthetic telemetry → validate &amp; clean → feature engineering →
            online anomaly detection (robust z-score + EWMA control chart) →
            scored against ground truth. Runs entirely on Vercel; no database.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setRunning(!running)}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-zinc-200 transition hover:border-zinc-500"
          >
            {running ? "⏸ Pause" : "▶ Resume"}
          </button>
          <div className="flex overflow-hidden rounded-md border border-zinc-700">
            {SPEEDS.map((s) => (
              <button
                key={s.ms}
                onClick={() => setIntervalMs(s.ms)}
                className={`px-2.5 py-1.5 transition ${
                  intervalMs === s.ms
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            onClick={reset}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-zinc-200 transition hover:border-zinc-500"
          >
            ↻ Reset
          </button>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-700 px-2.5 py-1.5 text-zinc-300 transition hover:border-zinc-500 hover:text-white"
          >
            GitHub ↗
          </a>
        </div>
      </header>

      {/* KPI cards (click to chart a metric) */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {METRIC_KEYS.map((key) => (
          <KpiCard
            key={key}
            label={METRIC_META[key].label}
            unit={METRIC_META[key].unit}
            value={last ? last.metrics[key].value : 0}
            series={seriesByMetric[key]}
            anomaly={last ? last.metrics[key].detection.isAnomaly : false}
            selected={metric === key}
            onSelect={() => setMetric(key)}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TimeSeriesChart
            points={points}
            metric={metric}
            label={METRIC_META[metric].label}
            unit={METRIC_META[metric].unit}
          />
          <p className="mt-3 text-xs leading-relaxed text-zinc-600">
            The shaded band is the EWMA centerline ± {3}σ control limit. Detected
            anomalies (red) are excluded from the rolling baseline to prevent
            contamination; amber ticks along the axis are the injected
            ground-truth anomalies the detector is scored against.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <QualityPanel
            quality={quality}
            score={score}
            totalProcessed={totalProcessed}
            intervalMs={intervalMs}
          />
          <DetectionLog points={points} />
        </div>
      </div>

      <footer className="mt-10 border-t border-zinc-900 pt-6 text-xs text-zinc-600">
        Stages: ingest → validate (forward-fill nulls &amp; out-of-range) →
        feature engineering (rolling median/MAD, EWMA) → ensemble detection →
        observability. All detectors are pure, unit-tested TypeScript.
      </footer>
    </main>
  );
}

function LiveDot({ live }: { live: boolean }) {
  return (
    <span className="ml-1 flex items-center gap-1 text-[11px]">
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          live ? "animate-pulse bg-emerald-400" : "bg-zinc-600"
        }`}
      />
      <span className={live ? "text-emerald-400" : "text-zinc-500"}>
        {live ? "live" : "paused"}
      </span>
    </span>
  );
}
