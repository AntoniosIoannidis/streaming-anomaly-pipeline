"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StreamProcessor, type ProcessedPoint } from "./pipeline";
import {
  computeQuality,
  scoreDetections,
  type DetectionScore,
  type QualityReport,
} from "./quality";
import type { RawPoint } from "./types";

const MAX_POINTS = 180; // visible rolling window
const WARMUP_TICKS = 60; // primed before the live stream begins
const SEED = 1337;

async function fetchBatch(from: number, count: number): Promise<RawPoint[]> {
  const res = await fetch(`/api/metrics?from=${from}&count=${count}&seed=${SEED}`);
  if (!res.ok) throw new Error(`metrics request failed (${res.status})`);
  const data = (await res.json()) as { points: RawPoint[] };
  return data.points;
}

export interface UseStream {
  points: ProcessedPoint[];
  quality: QualityReport;
  score: DetectionScore;
  running: boolean;
  intervalMs: number;
  totalProcessed: number;
  ready: boolean;
  setRunning: (running: boolean) => void;
  setIntervalMs: (ms: number) => void;
  reset: () => void;
}

export function useStream(): UseStream {
  const [points, setPoints] = useState<ProcessedPoint[]>([]);
  const [running, setRunning] = useState<boolean>(true);
  const [intervalMs, setIntervalMs] = useState<number>(700);
  const [totalProcessed, setTotalProcessed] = useState<number>(0);
  const [ready, setReady] = useState<boolean>(false);

  const processorRef = useRef<StreamProcessor | null>(null);
  const cursorRef = useRef<number>(0);

  const reset = useCallback(async () => {
    setReady(false);
    const processor = new StreamProcessor();
    processorRef.current = processor;

    const warm = await fetchBatch(0, WARMUP_TICKS);
    const processed = warm.map((raw) => processor.process(raw));
    cursorRef.current = WARMUP_TICKS;

    setPoints(processed.slice(-MAX_POINTS));
    setTotalProcessed(WARMUP_TICKS);
    setReady(true);
  }, []);

  // Prime the stream on mount.
  useEffect(() => {
    void reset();
  }, [reset]);

  // Live ticking.
  useEffect(() => {
    if (!running || !ready) return;
    let cancelled = false;

    async function tick(): Promise<void> {
      const processor = processorRef.current;
      if (!processor) return;
      const batch = await fetchBatch(cursorRef.current, 1);
      if (cancelled) return;
      cursorRef.current += batch.length;
      const processed = batch.map((raw) => processor.process(raw));
      setPoints((prev) => [...prev, ...processed].slice(-MAX_POINTS));
      setTotalProcessed((n) => n + processed.length);
    }

    const id = window.setInterval(() => {
      void tick();
    }, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [running, ready, intervalMs]);

  const quality = useMemo(() => computeQuality(points), [points]);
  const score = useMemo(() => scoreDetections(points), [points]);

  return {
    points,
    quality,
    score,
    running,
    intervalMs,
    totalProcessed,
    ready,
    setRunning,
    setIntervalMs,
    reset: () => void reset(),
  };
}
