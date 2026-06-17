"use client";

import type { DetectionScore, QualityReport } from "@/lib/quality";

interface Props {
  quality: QualityReport;
  score: DetectionScore;
  totalProcessed: number;
  intervalMs: number;
}

export function QualityPanel({
  quality,
  score,
  totalProcessed,
  intervalMs,
}: Props) {
  const eps = (1000 / intervalMs).toFixed(1);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Data quality
        </h3>
        <Meter label="Completeness" value={quality.completeness} good />
        <Meter label="Validity" value={quality.validity} good />
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-zinc-500">
          <Stat label="imputed (null)" value={quality.imputed} />
          <Stat label="out-of-range" value={quality.outOfRange} />
        </div>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Detector accuracy{" "}
          <span className="font-normal normal-case text-zinc-600">
            vs. ground truth
          </span>
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <ScoreTile label="precision" value={score.precision} />
          <ScoreTile label="recall" value={score.recall} />
          <ScoreTile label="F1" value={score.f1} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
          <Confusion label="TP" value={score.truePositives} tone="text-emerald-400" />
          <Confusion label="FP" value={score.falsePositives} tone="text-amber-400" />
          <Confusion label="FN" value={score.falseNegatives} tone="text-red-400" />
        </div>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Pipeline
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <BigStat label="events processed" value={totalProcessed.toLocaleString()} />
          <BigStat label="throughput" value={`${eps}/s`} />
        </div>
      </section>
    </div>
  );
}

function Meter({
  label,
  value,
  good,
}: {
  label: string;
  value: number;
  good?: boolean;
}) {
  const pct = Math.round(value * 100);
  const color = good && value >= 0.98 ? "bg-emerald-500" : "bg-amber-500";
  return (
    <div className="mb-2">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="tabular-nums text-zinc-300">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ScoreTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-2 text-center">
      <div className="text-lg font-semibold tabular-nums text-sky-300">
        {value.toFixed(2)}
      </div>
      <div className="text-[10px] uppercase tracking-wide text-zinc-500">
        {label}
      </div>
    </div>
  );
}

function Confusion({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <div className="rounded bg-zinc-950/50 py-1">
      <span className={`font-semibold tabular-nums ${tone}`}>{value}</span>{" "}
      <span className="text-zinc-600">{label}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <span>
      <span className="tabular-nums text-zinc-300">{value}</span> {label}
    </span>
  );
}

function BigStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xl font-semibold tabular-nums text-zinc-100">
        {value}
      </div>
      <div className="text-[11px] text-zinc-500">{label}</div>
    </div>
  );
}
