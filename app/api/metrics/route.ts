import { NextResponse } from "next/server";
import { generateBatch } from "@/lib/generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Synthetic telemetry source. Returns a deterministic batch of raw events for
 * ticks [from, from + count). Because generation is a pure function of the tick
 * index, the endpoint is stateless and reproducible.
 *
 *   GET /api/metrics?from=0&count=20&seed=1337
 */
export function GET(request: Request): NextResponse {
  const { searchParams } = new URL(request.url);
  const from = clampInt(searchParams.get("from"), 0, 0, Number.MAX_SAFE_INTEGER);
  const count = clampInt(searchParams.get("count"), 20, 1, 500);
  const seed = clampInt(searchParams.get("seed"), 1337, 0, 2 ** 31 - 1);

  const points = generateBatch(from, count, { seed });
  return NextResponse.json({ from, count, seed, points });
}

function clampInt(
  raw: string | null,
  fallback: number,
  lo: number,
  hi: number,
): number {
  const n = raw === null ? NaN : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, Math.floor(n)));
}
