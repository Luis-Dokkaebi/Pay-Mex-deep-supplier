/**
 * Pronóstico de costo puesto por semana con factores geopolíticos, estacionales
 * y cambiarios. Monte Carlo con semilla: mismo insumo, mismo resultado.
 *
 * Cada factor declara su ventana de vigencia, su impacto como rango y su estado
 * de verificación. El pronóstico nunca es mejor que sus supuestos: la UI debe
 * mostrar los factores junto con la curva.
 */
import { createRng, percentile, sampleTriangular, type Range } from './rng';

export type DriverKind = 'geopolítico' | 'estacional' | 'cambiario' | 'logístico';
export type DriverStatus = 'confirmado' | 'por verificar';

export interface Driver {
  readonly id: string;
  readonly label: string;
  readonly kind: DriverKind;
  readonly startIso: string;
  readonly endIso: string;
  /** Impacto relativo sobre el costo puesto (0.05 = +5%). */
  readonly impact: Range;
  readonly detail: string;
  readonly status: DriverStatus;
}

export const FORECAST_AS_OF = '2026-12-08';

export const DRIVERS: readonly Driver[] = [
  {
    id: 'flete-pico',
    label: 'Temporada alta de flete transpacífico antes del Año Nuevo Chino',
    kind: 'logístico',
    startIso: '2026-12-14',
    endIso: '2027-01-31',
    impact: { min: 0.01, mode: 0.03, max: 0.06 },
    detail: 'Las navieras suelen aplicar recargos de temporada alta en las semanas previas al cierre de fábricas.',
    status: 'por verificar',
  },
  {
    id: 'cny-2027',
    label: 'Año Nuevo Chino 2027 (6 de febrero): cierre de fábricas',
    kind: 'estacional',
    startIso: '2027-01-18',
    endIso: '2027-03-07',
    impact: { min: 0.02, mode: 0.05, max: 0.09 },
    detail: 'Cierre típico de 2 a 4 semanas; producción y cotizaciones se encarecen antes y se retrasan después.',
    status: 'confirmado',
  },
  {
    id: 'aranceles-mx',
    label: 'Aranceles de México a países sin tratado comercial',
    kind: 'geopolítico',
    startIso: '2026-01-01',
    endIso: '2027-12-31',
    impact: { min: 0, mode: 0.01, max: 0.04 },
    detail: 'Riesgo de ajustes adicionales a fracciones específicas. Validar fracción arancelaria en DOF/TIGIE.',
    status: 'por verificar',
  },
  {
    id: 'revision-tmec',
    label: 'Revisión conjunta del T-MEC (julio 2026 en adelante)',
    kind: 'geopolítico',
    startIso: '2026-12-01',
    endIso: '2027-06-30',
    impact: { min: -0.01, mode: 0.005, max: 0.03 },
    detail: 'Incertidumbre sobre reglas de origen y presión para endurecer importaciones de Asia.',
    status: 'por verificar',
  },
];

export interface ForecastInput {
  readonly baseUnitMXN: number;
  readonly startIso: string;
  readonly weeks: number;
  /** Volatilidad semanal del tipo de cambio (desviación relativa aproximada). */
  readonly fxWeeklyVol: number;
  readonly drivers?: readonly Driver[];
  readonly iterations?: number;
  readonly seed?: number;
}

export interface ForecastPoint {
  readonly weekIso: string;
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
  readonly activeDrivers: readonly string[];
}

export interface Forecast {
  readonly points: readonly ForecastPoint[];
  readonly bestWeek: ForecastPoint;
  readonly worstWeek: ForecastPoint;
  readonly savingVsWorstPct: number;
  readonly iterations: number;
  readonly seed: number;
}

const DAY_MS = 86_400_000;

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function isActive(d: Driver, iso: string): boolean {
  return iso >= d.startIso && iso <= d.endIso;
}

export function forecastCost(input: ForecastInput): Forecast {
  const drivers = input.drivers ?? DRIVERS;
  const iterations = input.iterations ?? 1500;
  const seed = input.seed ?? 2026;
  if (!(input.baseUnitMXN > 0) || input.weeks < 1) throw new Error('Pronóstico inválido: costo base y semanas deben ser positivos');
  const rng = createRng(seed);
  const points: ForecastPoint[] = [];
  for (let w = 0; w < input.weeks; w += 1) {
    const weekIso = addDays(input.startIso, w * 7);
    const active = drivers.filter((d) => isActive(d, weekIso));
    const spread = input.fxWeeklyVol * Math.sqrt(w + 1);
    const samples: number[] = [];
    for (let i = 0; i < iterations; i += 1) {
      const fx = sampleTriangular(rng, { min: 1 - spread * 1.6, mode: 1, max: 1 + spread * 2 });
      const bump = active.reduce((acc, d) => acc + sampleTriangular(rng, d.impact), 0);
      samples.push(input.baseUnitMXN * fx * (1 + bump));
    }
    samples.sort((a, b) => a - b);
    points.push({
      weekIso,
      p10: percentile(samples, 10),
      p50: percentile(samples, 50),
      p90: percentile(samples, 90),
      activeDrivers: active.map((d) => d.id),
    });
  }
  const bestWeek = points.reduce((b, p) => (p.p50 < b.p50 ? p : b), points[0]);
  const worstWeek = points.reduce((b, p) => (p.p50 > b.p50 ? p : b), points[0]);
  return {
    points,
    bestWeek,
    worstWeek,
    savingVsWorstPct: ((worstWeek.p50 - bestWeek.p50) / worstWeek.p50) * 100,
    iterations,
    seed,
  };
}
