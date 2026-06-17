"use client";

import { Sparkline } from "./Sparkline";

interface Props {
  label: string;
  value: number;
  unit: string;
  series: number[];
  anomaly: boolean;
  selected: boolean;
  onSelect: () => void;
}

export function KpiCard({
  label,
  value,
  unit,
  series,
  anomaly,
  selected,
  onSelect,
}: Props) {
  return (
    <button
      onClick={onSelect}
      className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition ${
        selected
          ? "border-sky-500/60 bg-sky-500/5"
          : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-zinc-500">
          {label}
        </span>
        {anomaly && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-red-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            anomaly
          </span>
        )}
      </div>
      <div className="flex items-end gap-1">
        <span className="text-2xl font-semibold tabular-nums text-zinc-100">
          {formatValue(value)}
        </span>
        <span className="mb-0.5 text-xs text-zinc-500">{unit}</span>
      </div>
      <Sparkline
        data={series}
        stroke={anomaly ? "#f87171" : selected ? "#38bdf8" : "#71717a"}
      />
    </button>
  );
}

function formatValue(value: number): string {
  if (value >= 1000) return value.toFixed(0);
  if (value >= 100) return value.toFixed(1);
  return value.toFixed(2);
}
