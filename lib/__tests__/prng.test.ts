import { describe, it, expect } from "vitest";
import { mulberry32, seededRng, gaussian } from "../prng";

describe("prng", () => {
  it("is deterministic for a given seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("produces values in [0, 1)", () => {
    const r = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("seededRng is reproducible per tick and varies across ticks", () => {
    expect(seededRng(1, 1)()).toBe(seededRng(1, 1)());
    expect(seededRng(1, 1)()).not.toBe(seededRng(1, 2)());
  });

  it("gaussian approximates a standard normal over many samples", () => {
    const r = mulberry32(99);
    const xs = Array.from({ length: 5000 }, () => gaussian(r));
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(
      xs.reduce((a, b) => a + (b - m) * (b - m), 0) / xs.length,
    );
    expect(Math.abs(m)).toBeLessThan(0.1);
    expect(Math.abs(sd - 1)).toBeLessThan(0.1);
  });
});
