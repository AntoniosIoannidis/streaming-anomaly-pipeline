"use client";

import { useMemo } from "react";
import type { ProcessedPoint } from "@/lib/pipeline";
import type { MetricKey } from "@/lib/types";

interface Props {
  points: ProcessedPoint[];
  metric: MetricKey;
  label: string;
  unit: string;
}

const W = 1000;
const H = 300;
const PAD = { top: 16, right: 16, bottom: 22, left: 16 };

/**
 * Hand-built SVG time-series chart: the metric value, the EWMA centerline with
 * its k·σ control band, detected-anomaly bands, and ground-truth ticks. No
 * charting library — just maths and SVG.
 */
export function TimeSeriesChart({ points, metric, label, unit }: Props) {
  const view = useMemo(() => buildView(points, metric), [points, metric]);

  if (!view) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/40 text-sm text-zinc-600">
        priming stream…
      </div>
    );
  }

  const { valueLine, ewmaLine, bandPath, anomalies, injected, yMin, yMax, last } =
    view;

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">
          {label} <span className="text-zinc-500">/ {unit}</span>
        </h2>
        <div className="flex items-center gap-3 text-[11px] text-zinc-500">
          <Legend color="#38bdf8" label="value" />
          <Legend color="#a3a3a3" label="EWMA" dashed />
          <Legend color="#ef4444" label="detected" />
          <Legend color="#f59e0b" label="injected" />
        </div>
      </div>

      <div className="relative h-72 w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {/* gridlines */}
          {[0.25, 0.5, 0.75].map((g) => (
            <line
              key={g}
              x1={PAD.left}
              x2={W - PAD.right}
              y1={PAD.top + g * (H - PAD.top - PAD.bottom)}
              y2={PAD.top + g * (H - PAD.top - PAD.bottom)}
              stroke="#27272a"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* detected-anomaly bands */}
          {anomalies.map((x, i) => (
            <rect
              key={`a-${i}`}
              x={x - 2}
              y={PAD.top}
              width={4}
              height={H - PAD.top - PAD.bottom}
              fill="#ef4444"
              opacity={0.16}
            />
          ))}

          {/* EWMA control band */}
          <path d={bandPath} fill="#38bdf8" opacity={0.08} />

          {/* EWMA centerline */}
          <polyline
            points={ewmaLine}
            fill="none"
            stroke="#a3a3a3"
            strokeWidth={1.25}
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />

          {/* value line */}
          <polyline
            points={valueLine}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.75}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* ground-truth injected ticks */}
          {injected.map((x, i) => (
            <rect
              key={`g-${i}`}
              x={x - 1}
              y={H - PAD.bottom + 2}
              width={2}
              height={6}
              fill="#f59e0b"
            />
          ))}
        </svg>

        {/* y-axis labels */}
        <div className="pointer-events-none absolute inset-y-0 left-1 flex flex-col justify-between py-3 text-[10px] tabular-nums text-zinc-600">
          <span>{formatTick(yMax)}</span>
          <span>{formatTick(yMin)}</span>
        </div>

        {/* current value */}
        <div className="pointer-events-none absolute right-2 top-2 rounded bg-zinc-950/70 px-2 py-1 text-xs tabular-nums text-sky-300">
          {formatTick(last)} {unit}
        </div>
      </div>
    </div>
  );
}

interface View {
  valueLine: string;
  ewmaLine: string;
  bandPath: string;
  anomalies: number[];
  injected: number[];
  yMin: number;
  yMax: number;
  last: number;
}

function buildView(points: ProcessedPoint[], metric: MetricKey): View | null {
  if (points.length < 2) return null;

  const values = points.map((p) => p.metrics[metric].value);
  const upper = points.map((p) => p.metrics[metric].detection.ewmaUpper);
  const lower = points.map((p) => p.metrics[metric].detection.ewmaLower);
  const ewma = points.map((p) => p.metrics[metric].detection.ewmaMean);

  let yMin = Infinity;
  let yMax = -Infinity;
  for (const arr of [values, upper, lower]) {
    for (const v of arr) {
      if (Number.isFinite(v)) {
        if (v < yMin) yMin = v;
        if (v > yMax) yMax = v;
      }
    }
  }
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) return null;
  const pad = (yMax - yMin || 1) * 0.08;
  yMin -= pad;
  yMax -= -pad;

  const n = points.length;
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (n - 1)) * plotW;
  const y = (v: number) =>
    PAD.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;

  const toLine = (arr: number[]) =>
    arr.map((v, i) => `${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(" ");

  const bandPath =
    "M " +
    upper.map((v, i) => `${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(" L ") +
    " L " +
    lower
      .map((v, i) => `${x(n - 1 - i).toFixed(2)} ${y(lower[n - 1 - i]).toFixed(2)}`)
      .join(" L ") +
    " Z";

  const anomalies: number[] = [];
  const injected: number[] = [];
  points.forEach((p, i) => {
    if (p.metrics[metric].detection.isAnomaly) anomalies.push(x(i));
    if (p.injectedAnomaly) injected.push(x(i));
  });

  return {
    valueLine: toLine(values),
    ewmaLine: toLine(ewma),
    bandPath,
    anomalies,
    injected,
    yMin,
    yMax,
    last: values[values.length - 1],
  };
}

function Legend({
  color,
  label,
  dashed,
}: {
  color: string;
  label: string;
  dashed?: boolean;
}) {
  return (
    <span className="flex items-center gap-1">
      <span
        className="inline-block h-0 w-3 border-t-2"
        style={{ borderColor: color, borderStyle: dashed ? "dashed" : "solid" }}
      />
      {label}
    </span>
  );
}

function formatTick(v: number): string {
  if (Math.abs(v) >= 1000) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(1);
  return v.toFixed(2);
}
