# Streaming Anomaly Pipeline

A real-time **streaming data pipeline** and **online anomaly-detection** dashboard, deployable to Vercel with zero configuration and no database. It ingests a synthetic telemetry stream, validates and cleans it, engineers rolling features, detects anomalies with a two-detector ensemble, and **scores the detector against injected ground truth** — all in pure, unit-tested TypeScript, visualized with hand-built SVG (no charting library).

![stack](https://img.shields.io/badge/Next.js-16-black) ![ts](https://img.shields.io/badge/TypeScript-strict-blue) ![tests](https://img.shields.io/badge/tested-vitest-green) ![deploy](https://img.shields.io/badge/deploy-Vercel-black)

> **Live demo:** _deploy with the button below and drop your URL here._
> [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/AntoniosIoannidis/streaming-anomaly-pipeline)

---

## Why this project

Anomaly detection on streaming telemetry is a core AI/ML **data-engineering** task: you have to handle dirty data, engineer features online, run detectors that don't fall over on outliers, and prove the detector actually works. This project does all four, end to end, and makes every stage observable.

- **Streaming ETL** — ingest → validate/clean (forward-fill nulls & out-of-range readings) → feature engineering → detection, one event at a time.
- **Two-detector ensemble** — robust z-score (median/MAD) + EWMA control chart, with detected anomalies excluded from the rolling baseline to avoid contamination.
- **Honest evaluation** — the generator injects *labelled* anomalies, so the dashboard shows live **precision / recall / F1** against ground truth, not just pretty lines.
- **Data-quality monitoring** — completeness and validity computed over the rolling window.
- **Zero infrastructure** — the synthetic source is a pure function of the tick index, so the API is stateless and the whole thing runs on Vercel serverless.

## Architecture

```
   ┌──────────────────────────┐         ┌──────────────────────────────────────────┐
   │  /api/metrics (server)   │         │            client pipeline                │
   │  synthetic telemetry,    │  poll   │                                           │
   │  pure fn of tick index   │ ──────▶ │  validate ─▶ feature eng ─▶ detect ─▶ score│
   │  (seasonality+trend+noise│         │  (clean)     (MAD, EWMA)   (ensemble) (P/R)│
   │   +injected anomalies    │         └───────────────────┬───────────────────────┘
   │   +data-quality faults)  │                             ▼
   └──────────────────────────┘             live dashboard: time-series + control band,
                                             KPI cards, data-quality, precision/recall, log
```

The data **source** lives on the server (`lib/generator.ts` behind `/api/metrics`); the **processing** runs on the client (`lib/pipeline.ts`, `detectors.ts`, `features.ts`, `quality.ts`) — a clean separation of "where data comes from" and "how it's processed", and every processing module is pure and unit-tested.

## How it works

| Stage | File | What it does |
| --- | --- | --- |
| Source | `lib/generator.ts` | Deterministic telemetry: daily seasonality + trend + Gaussian noise, with **labelled** behavioural anomalies and separate data-quality faults (nulls / out-of-range). |
| Validate | `lib/pipeline.ts` | Forward-fills missing and impossible readings with the last known good value; flags each repair. |
| Features | `lib/features.ts` | Rolling `mean` / `std` / `median` / `MAD`, EWMA step. |
| Detect | `lib/detectors.ts` | Robust z-score (`0.6745·(x−median)/MAD`) + EWMA ± k·σ control band; ensemble; baseline contamination guard. |
| Score | `lib/quality.ts` | Data-quality (completeness, validity) + detector precision / recall / F1 vs. ground truth. |
| Stream | `lib/useStream.ts` | React hook: primes a warmup window, then polls and processes live into a bounded buffer. |
| Visualize | `components/*` | Hand-built SVG time-series with control band, KPI sparklines, quality panel, detection log. |

## The detectors

**Robust z-score (MAD).** Median and Median Absolute Deviation are outlier-resistant, so a handful of spikes don't inflate the baseline the way mean/σ would. A point is flagged when `|0.6745·(x − median)/MAD|` exceeds the threshold (default 3.5).

**EWMA control chart.** An exponentially weighted centerline with a `k·σ` band (default k = 3) catches sustained drift that a windowed robust test can be slow on.

The ensemble flags a point if **either** detector fires (favouring recall), and **excludes flagged points from the rolling baseline** so one spike can't desensitize the detector to the next one.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000

npm test             # run the Vitest suite
npm run typecheck    # strict type-check
npm run build        # production build
```

No environment variables are required.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new) — Next.js is auto-detected, no settings needed.

## Production notes & honest trade-offs

A real deployment would swap the synthetic source for a stream (Kafka / Kinesis / a metrics API) and:

- **Persist detector state** (per-series window + EWMA) in Redis or a stateful stream processor (Flink / Faust) so it survives restarts and scales horizontally.
- **Add seasonality-aware detection** (STL decomposition or Prophet-style residuals) for metrics with strong daily/weekly cycles.
- **Alerting & dedup** — debounce, group correlated alerts, and route them, rather than logging every flag.
- **Backtesting** — run detectors over historical data and tune thresholds against labelled incidents (the precision/recall harness here is the seed of that).

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Vitest · hand-built SVG (no chart library)

## License

[MIT](./LICENSE) © Antonios Ioannidis
