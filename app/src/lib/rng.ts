/**
 * Generador pseudoaleatorio con semilla (mulberry32) para que las simulaciones
 * Monte Carlo sean reproducibles: misma semilla, mismo resultado.
 */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rango incierto: mínimo, más probable y máximo (distribución triangular). */
export interface Range {
  readonly min: number;
  readonly mode: number;
  readonly max: number;
}

export function fixed(value: number): Range {
  return { min: value, mode: value, max: value };
}

export function sampleTriangular(rng: Rng, range: Range): number {
  const { min, mode, max } = range;
  if (max <= min) return min;
  const u = rng();
  const cut = (mode - min) / (max - min);
  if (u < cut) return min + Math.sqrt(u * (max - min) * (mode - min));
  return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}

export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return Number.NaN;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[idx];
}

export interface Summary {
  readonly mean: number;
  readonly p5: number;
  readonly p50: number;
  readonly p95: number;
  readonly n: number;
}

export function summarize(values: readonly number[]): Summary {
  const sorted = [...values].sort((a, b) => a - b);
  const mean = sorted.reduce((acc, v) => acc + v, 0) / (sorted.length || 1);
  return {
    mean,
    p5: percentile(sorted, 5),
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    n: sorted.length,
  };
}
