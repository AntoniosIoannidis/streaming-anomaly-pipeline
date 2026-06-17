/**
 * Deterministic pseudo-random number generation.
 *
 * A seeded PRNG keeps the synthetic stream fully reproducible: the same tick
 * always yields the same data, which makes the generator stateless (and so
 * serverless-friendly) and the tests deterministic.
 */

/** mulberry32 — small, fast, well-distributed 32-bit PRNG. Returns [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A PRNG whose seed is derived from a base seed and a tick index. */
export function seededRng(seed: number, tick: number): () => number {
  return mulberry32((seed ^ Math.imul(tick + 1, 2654435761)) >>> 0);
}

/** Standard-normal sample from a uniform generator (Box–Muller). */
export function gaussian(rng: () => number, mean = 0, std = 1): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  const mag = Math.sqrt(-2 * Math.log(u));
  return mean + std * mag * Math.cos(2 * Math.PI * v);
}
