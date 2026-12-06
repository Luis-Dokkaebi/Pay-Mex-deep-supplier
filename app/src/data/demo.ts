/**
 * DATOS DE EJEMPLO — SIMULACIÓN.
 * Productos, proveedores, creadores y señales son ficticios. No representan
 * mercados, personas, empresas ni ventas reales. Sirven para probar los motores.
 */
import type { CostInput, DataStatus, LandedCostInput } from '../lib/landedCost';
import type { Alternative } from '../lib/optimizer';
import { computeLandedCost } from '../lib/landedCost';
import type { Range } from '../lib/rng';
import { createRng } from '../lib/rng';
import type { Signal, SignalLevel } from '../lib/signals';
import type { ComponentValues, PenaltyKey } from '../lib/opportunityScore';

export const DEMO_DATA_AS_OF = '2026-12-01';

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly variants: readonly string[];
  readonly unitPriceUSD: Range;
  readonly sellPriceMXN: Range;
  readonly tariff: { readonly value: Range; readonly status: DataStatus };
  readonly regulatoryUncertain: boolean;
  readonly trend: { readonly growth: number; readonly persistenceWeeks: number; readonly priceTrend30dPct: number };
  readonly score: ComponentValues;
  readonly penalties: readonly PenaltyKey[];
  /** Descuento (%) que ofrece la siguiente escala de volumen. */
  readonly nextTierDiscountPct: number;
}

export interface Supplier {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly kind: 'fábrica declarada' | 'intermediario';
  readonly priceFactor: number;
  readonly moq: number;
  readonly productionDays: number;
  readonly failureRisk: number;
  readonly defectRate: number;
  readonly evidence: readonly string[];
  readonly verificationMethod: string | null;
  readonly quotedAt: string;
  readonly quoteValidDays: number;
  readonly paymentTerms: string;
  readonly products: readonly string[];
}

export interface Route {
  readonly id: 'maritimo' | 'aereo';
  readonly label: string;
  readonly freightPerUnitMXN: Range;
  readonly transitDays: number;
  readonly transitStdDays: number;
}

export const PRODUCTS: readonly Product[] = [
  {
    id: 'mini-proyector',
    name: 'Mini proyector portátil 1080p',
    category: 'Electrónica',
    variants: ['Blanco', 'Negro'],
    unitPriceUSD: { min: 24, mode: 27, max: 31 },
    sellPriceMXN: { min: 1150, mode: 1390, max: 1590 },
    tariff: { value: { min: 0.1, mode: 0.15, max: 0.2 }, status: 'estimado' },
    regulatoryUncertain: false,
    trend: { growth: 0.32, persistenceWeeks: 7, priceTrend30dPct: -1.5 },
    score: { intent: 0.72, trend: 0.68, margin: 0.55, creators: 0.6, localDemand: 0.58, supplier: 0.6, logistics: 0.7, differentiation: 0.4, evidence: 0.5 },
    penalties: ['importCostsUnconfirmed'],
    nextTierDiscountPct: 2,
  },
  {
    id: 'termo-acero',
    name: 'Termo de acero inoxidable 1 L',
    category: 'Hogar',
    variants: ['Arena', 'Verde salvia', 'Negro'],
    unitPriceUSD: { min: 3.1, mode: 3.6, max: 4.2 },
    sellPriceMXN: { min: 290, mode: 349, max: 399 },
    tariff: { value: { min: 0.15, mode: 0.2, max: 0.25 }, status: 'estimado' },
    regulatoryUncertain: false,
    trend: { growth: 0.12, persistenceWeeks: 11, priceTrend30dPct: 0.5 },
    score: { intent: 0.55, trend: 0.5, margin: 0.7, creators: 0.7, localDemand: 0.62, supplier: 0.7, logistics: 0.8, differentiation: 0.3, evidence: 0.6 },
    penalties: [],
    nextTierDiscountPct: 5,
  },
  {
    id: 'lampara-aro',
    name: 'Lámpara de aro LED 26 cm',
    category: 'Creadores de contenido',
    variants: ['Con tripié', 'Sin tripié'],
    unitPriceUSD: { min: 4.5, mode: 5.2, max: 6.0 },
    sellPriceMXN: { min: 260, mode: 299, max: 349 },
    tariff: { value: { min: 0.1, mode: 0.15, max: 0.2 }, status: 'estimado' },
    regulatoryUncertain: false,
    trend: { growth: -0.08, persistenceWeeks: 2, priceTrend30dPct: -6 },
    score: { intent: 0.35, trend: 0.2, margin: 0.4, creators: 0.3, localDemand: 0.4, supplier: 0.65, logistics: 0.7, differentiation: 0.15, evidence: 0.45 },
    penalties: ['shortLivedTrend', 'singleInfluencer'],
    nextTierDiscountPct: 3,
  },
  {
    id: 'organizador-acrilico',
    name: 'Organizador acrílico de cosméticos',
    category: 'Belleza',
    variants: ['3 niveles', '5 niveles'],
    unitPriceUSD: { min: 2.4, mode: 2.9, max: 3.5 },
    sellPriceMXN: { min: 240, mode: 279, max: 319 },
    tariff: { value: { min: 0.1, mode: 0.15, max: 0.3 }, status: 'desconocido' },
    regulatoryUncertain: true,
    trend: { growth: 0.21, persistenceWeeks: 4, priceTrend30dPct: 0 },
    score: { intent: 0.6, trend: 0.55, margin: null, creators: 0.45, localDemand: 0.5, supplier: 0.4, logistics: null, differentiation: 0.35, evidence: 0.4 },
    penalties: ['regulatoryUncertain', 'importCostsUnconfirmed', 'vanityOnly'],
    nextTierDiscountPct: 2,
  },
];

export const SUPPLIERS: readonly Supplier[] = [
  {
    id: 'S-A', name: 'Proveedor Demo A', city: 'Shenzhen (ejemplo)', kind: 'fábrica declarada', priceFactor: 1.0, moq: 300,
    productionDays: 15, failureRisk: 0.05, defectRate: 0.02,
    evidence: ['Licencia comercial (ejemplo)', 'Video de planta (ejemplo)', 'Muestra recibida (ejemplo)'],
    verificationMethod: 'Revisión documental + muestra física (SIMULACIÓN)',
    quotedAt: '2026-11-25', quoteValidDays: 21, paymentTerms: '30% anticipo / 70% contra BL',
    products: ['mini-proyector', 'lampara-aro', 'termo-acero'],
  },
  {
    id: 'S-B', name: 'Proveedor Demo B', city: 'Yiwu (ejemplo)', kind: 'intermediario', priceFactor: 0.88, moq: 500,
    productionDays: 12, failureRisk: 0.14, defectRate: 0.06,
    evidence: [], verificationMethod: null,
    quotedAt: '2026-11-28', quoteValidDays: 10, paymentTerms: '100% anticipo',
    products: ['mini-proyector', 'termo-acero', 'organizador-acrilico', 'lampara-aro'],
  },
  {
    id: 'S-C', name: 'Proveedor Demo C', city: 'Ningbo (ejemplo)', kind: 'fábrica declarada', priceFactor: 1.07, moq: 200,
    productionDays: 18, failureRisk: 0.04, defectRate: 0.015,
    evidence: ['Licencia comercial (ejemplo)', 'Auditoría de terceros (ejemplo)'],
    verificationMethod: 'Auditoría de tercero (SIMULACIÓN)',
    quotedAt: '2026-11-20', quoteValidDays: 30, paymentTerms: '30% anticipo / 70% contra BL',
    products: ['mini-proyector', 'termo-acero', 'organizador-acrilico'],
  },
];

export const ROUTES: readonly Route[] = [
  { id: 'maritimo', label: 'Marítimo LCL Shenzhen → Manzanillo', freightPerUnitMXN: { min: 9, mode: 12, max: 18 }, transitDays: 32, transitStdDays: 6 },
  { id: 'aereo', label: 'Aéreo consolidado → AICM', freightPerUnitMXN: { min: 38, mode: 46, max: 60 }, transitDays: 7, transitStdDays: 2 },
];

export const DEFAULT_UNITS = 500;
export const DEFAULT_FX: Range = { min: 17.6, mode: 18.4, max: 19.6 };
export const DEMO_TODAY = '2026-12-06';

export function isVerified(s: Supplier): boolean {
  return s.evidence.length > 0 && s.verificationMethod !== null;
}

export function quoteExpiresInDays(s: Supplier, todayIso = DEMO_TODAY): number {
  const ms = Date.parse(s.quotedAt) + s.quoteValidDays * 86_400_000 - Date.parse(todayIso);
  return Math.round(ms / 86_400_000);
}

function scaled(r: Range, f: number): Range {
  return { min: r.min * f, mode: r.mode * f, max: r.max * f };
}

function cost(label: string, mode: number, status: DataStatus, spread = 0.15): CostInput {
  return { label, valueMXN: { min: mode * (1 - spread), mode, max: mode * (1 + spread * 2) }, status };
}

export function buildLandedInput(p: Product, s: Supplier, r: Route, units: number): LandedCostInput {
  const verified = isVerified(s);
  return {
    units,
    unitPriceUSD: scaled(p.unitPriceUSD, s.priceFactor),
    fxMXNperUSD: DEFAULT_FX,
    samplesMXN: cost('Muestras', 1800, 'estimado'),
    inspectionMXN: cost('Inspección pre-embarque', verified ? 3500 : 0, verified ? 'estimado' : 'desconocido'),
    packagingMXN: cost('Embalaje de exportación', units * 2.5, 'estimado'),
    freightMXN: { label: `Flete ${r.label}`, valueMXN: scaled(r.freightPerUnitMXN, units), status: 'estimado' },
    insuranceRate: 0.004,
    tariffRate: p.tariff,
    brokerMXN: cost('Agente aduanal', 6500, 'estimado'),
    storageMXN: cost('Almacenaje', r.id === 'maritimo' ? 2400 : 900, 'estimado'),
    lastMileMXN: cost('Última milla', units * 8, 'estimado'),
    feesRate: 0.015,
    contingencyRate: 0.05,
  };
}

export function alternativesFor(p: Product, units = DEFAULT_UNITS): Alternative[] {
  return SUPPLIERS.filter((s) => s.products.includes(p.id)).flatMap((s) =>
    ROUTES.map((r) => ({
      id: `${s.id}·${r.id}`,
      supplierId: s.id,
      route: r.label,
      units,
      unitCostMXN: computeLandedCost(buildLandedInput(p, s, r, units)).perUnitMXN,
      leadTimeDays: s.productionDays + r.transitDays,
      leadTimeStdDays: r.transitStdDays,
      failureRisk: s.failureRisk,
      defectRate: s.defectRate,
      moq: s.moq,
      supplierVerified: isVerified(s),
    })),
  );
}

/** Estados con señales de EJEMPLO. El resto del país aparece como "sin datos". */
export const DEMO_STATE_COVERAGE: Readonly<Record<string, number>> = { CDMX: 1.0, JAL: 0.7, NL: 0.6, PUE: 0.35, YUC: 0.2 };

const LEVEL_MIX: readonly [SignalLevel, number][] = [
  ['promocion', 0.45],
  ['intencion', 0.4],
  ['compra_reportada', 0.12],
  ['compra_confirmada', 0.03],
];

function pickLevel(u: number): SignalLevel {
  let acc = 0;
  for (const [level, w] of LEVEL_MIX) {
    acc += w;
    if (u < acc) return level;
  }
  return 'promocion';
}

/** Genera señales ficticias deterministas (semilla fija). */
export function generateDemoSignals(seed = 7): Signal[] {
  const rng = createRng(seed);
  const out: Signal[] = [];
  for (const [state, weight] of Object.entries(DEMO_STATE_COVERAGE)) {
    for (const p of PRODUCTS) {
      const n = Math.round(weight * (20 + rng() * 140) * (1 + p.trend.growth));
      const creatorPool = p.penalties.includes('singleInfluencer') ? 1 : 9;
      for (let i = 0; i < n; i += 1) {
        const level = pickLevel(rng());
        const day = 1 + Math.floor(rng() * 28);
        out.push({
          id: `${state}-${p.id}-${i}`,
          productId: p.id,
          stateCode: state,
          level,
          creatorHandle: `@creador_demo_${1 + Math.floor(rng() * creatorPool)}`,
          postRef: `ejemplo://publicacion/${p.id}/${i % 12}`,
          publishedAt: `2026-11-${String(day).padStart(2, '0')}`,
          capturedAt: DEMO_DATA_AS_OF,
          source: 'Conjunto de ejemplo (SIMULACIÓN)',
          confirmedSource: level === 'compra_confirmada' ? 'ventas_propias' : undefined,
        });
      }
    }
  }
  return out;
}

export const DEMO_SIGNALS: readonly Signal[] = generateDemoSignals();

export const DEMO_COMMENTS: readonly string[] = [
  '¿Dónde lo compro en Guadalajara?',
  '¿Cuánto cuesta con envío?',
  '¿Hacen envíos a Mérida?',
  'Pásame el link porfa',
  'Ya lo pedí, a ver qué tal',
  'Qué bonito video',
  'Ya me llegó y funciona bien',
  'Me interesa para mi tienda',
];
