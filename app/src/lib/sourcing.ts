/**
 * Búsqueda global de proveedores y costo puesto en México por país de origen.
 *
 * Los perfiles de país (tratados, tránsito, riesgo) son supuestos de trabajo.
 * Las cotizaciones de la demo son ilustrativas: el swarm real las obtendría de
 * proveedores verificados. Aranceles: validar fracción en DOF/TIGIE.
 */
import { computeLandedCost, type DataStatus, type LandedCostInput } from './landedCost';
import type { Range } from './rng';

export interface CountryProfile {
  readonly code: string;
  readonly name: string;
  readonly flag: string;
  /** Tratado con México que puede dar preferencia arancelaria, o null. */
  readonly agreement: string | null;
  readonly port: string;
  readonly transitDays: number;
  readonly freightMXNperKg: Range;
  /** Riesgo país 0–1: político, cambiario, logístico y de cumplimiento. */
  readonly risk: number;
  readonly riskNotes: readonly string[];
  /** Mercado poco explorado por importadores mexicanos. */
  readonly frontier: boolean;
  /** Multiplicador de precio FOB por categoría; ausente = no compite en esa categoría. */
  readonly priceIndex: Readonly<Partial<Record<string, number>>>;
}

export const COUNTRIES: readonly CountryProfile[] = [
  {
    code: 'CN', name: 'China', flag: '🇨🇳', agreement: null, port: 'Shenzhen / Ningbo → Manzanillo', transitDays: 30,
    freightMXNperKg: { min: 7, mode: 9, max: 13 }, risk: 0.25, frontier: false,
    riskNotes: ['Sin tratado: aplica arancel ampliado 2026', 'Alta concentración de compras del mercado'],
    priceIndex: { Playeras: 1, Sudaderas: 1, Electrónica: 1, Audio: 1, Hogar: 1, Belleza: 1, Navidad: 1, Juguetes: 1 },
  },
  {
    code: 'VN', name: 'Vietnam', flag: '🇻🇳', agreement: 'CPTPP', port: 'Hai Phong → Manzanillo', transitDays: 34,
    freightMXNperKg: { min: 8, mode: 11, max: 15 }, risk: 0.15, frontier: false,
    riskNotes: ['Preferencia CPTPP sujeta a regla de origen', 'Textil: regla "yarn-forward" (hilo de la región)'],
    priceIndex: { Playeras: 0.96, Sudaderas: 0.97, Electrónica: 1.08, Audio: 1.06, Hogar: 1.05, Navidad: 1.1 },
  },
  {
    code: 'BD', name: 'Bangladesh', flag: '🇧🇩', agreement: null, port: 'Chittagong → Manzanillo', transitDays: 46,
    freightMXNperKg: { min: 12, mode: 16, max: 22 }, risk: 0.35, frontier: true,
    riskNotes: ['Inestabilidad política reciente', 'Cortes de energía en temporada alta', 'Tránsito largo con transbordo'],
    priceIndex: { Playeras: 0.78, Sudaderas: 0.82 },
  },
  {
    code: 'PK', name: 'Pakistán', flag: '🇵🇰', agreement: null, port: 'Karachi → Manzanillo', transitDays: 42,
    freightMXNperKg: { min: 12, mode: 17, max: 24 }, risk: 0.45, frontier: true,
    riskNotes: ['Restricciones cambiarias y de pagos', 'Riesgo de seguridad en rutas internas'],
    priceIndex: { Playeras: 0.84, Sudaderas: 0.86, Hogar: 0.97 },
  },
  {
    code: 'KH', name: 'Camboya', flag: '🇰🇭', agreement: null, port: 'Sihanoukville → Manzanillo', transitDays: 38,
    freightMXNperKg: { min: 10, mode: 13, max: 18 }, risk: 0.3, frontier: true,
    riskNotes: ['Base proveedora pequeña', 'Dependencia de tela importada'],
    priceIndex: { Playeras: 0.85, Sudaderas: 0.88 },
  },
  {
    code: 'IN', name: 'India', flag: '🇮🇳', agreement: null, port: 'Nhava Sheva → Manzanillo', transitDays: 40,
    freightMXNperKg: { min: 10, mode: 15, max: 20 }, risk: 0.2, frontier: false,
    riskNotes: ['Calidad muy variable entre clústeres'],
    priceIndex: { Playeras: 0.9, Sudaderas: 0.93, Hogar: 0.95, Belleza: 0.98, Electrónica: 1.12 },
  },
  {
    code: 'EG', name: 'Egipto', flag: '🇪🇬', agreement: null, port: 'Alejandría → Veracruz', transitDays: 35,
    freightMXNperKg: { min: 11, mode: 18, max: 28 }, risk: 0.4, frontier: true,
    riskNotes: ['Volatilidad de la libra egipcia', 'Disrupciones en mar Rojo / Suez'],
    priceIndex: { Playeras: 0.92, Sudaderas: 0.95 },
  },
  {
    code: 'TR', name: 'Turquía', flag: '🇹🇷', agreement: null, port: 'Estambul → Veracruz', transitDays: 32,
    freightMXNperKg: { min: 10, mode: 17, max: 24 }, risk: 0.3, frontier: true,
    riskNotes: ['Inflación alta de la lira', 'Ventaja en lotes chicos y tiempos cortos'],
    priceIndex: { Playeras: 1.15, Sudaderas: 1.1, Hogar: 1.2 },
  },
];

/** Arancel estimado por categoría: con preferencia de tratado vs. sin tratado (2026). */
export const CATEGORY_TARIFFS: Readonly<Record<string, { readonly preferential: Range; readonly nonAgreement: Range; readonly note: string }>> = {
  Playeras: { preferential: { min: 0, mode: 0.05, max: 0.35 }, nonAgreement: { min: 0.3, mode: 0.35, max: 0.35 }, note: 'Prendas de vestir: arancel ampliado a países sin tratado' },
  Sudaderas: { preferential: { min: 0, mode: 0.05, max: 0.35 }, nonAgreement: { min: 0.3, mode: 0.35, max: 0.35 }, note: 'Prendas de vestir: arancel ampliado a países sin tratado' },
  Electrónica: { preferential: { min: 0, mode: 0, max: 0.05 }, nonAgreement: { min: 0.05, mode: 0.15, max: 0.2 }, note: 'Depende de la fracción (proyector, accesorio)' },
  Audio: { preferential: { min: 0, mode: 0, max: 0.05 }, nonAgreement: { min: 0.05, mode: 0.15, max: 0.2 }, note: 'Depende de la fracción' },
  Hogar: { preferential: { min: 0, mode: 0.03, max: 0.1 }, nonAgreement: { min: 0.15, mode: 0.2, max: 0.3 }, note: 'Artículos de acero y plástico para el hogar' },
  Belleza: { preferential: { min: 0, mode: 0.03, max: 0.1 }, nonAgreement: { min: 0.1, mode: 0.15, max: 0.3 }, note: 'Puede requerir regulación no arancelaria' },
  Navidad: { preferential: { min: 0, mode: 0.05, max: 0.1 }, nonAgreement: { min: 0.15, mode: 0.2, max: 0.3 }, note: 'Series LED: revisar NOM de seguridad eléctrica' },
  Juguetes: { preferential: { min: 0, mode: 0.05, max: 0.15 }, nonAgreement: { min: 0.2, mode: 0.3, max: 0.35 }, note: 'Juguetes: NOM de seguridad e información comercial' },
};

export interface SourcingProduct {
  readonly id: string;
  readonly category: string;
  /** Precio FOB de referencia en China (USD/pieza). */
  readonly baseFobUSD: number;
  readonly unitWeightKg: number;
}

export type Verification = 'auditada' | 'documental' | 'sin verificar';

export interface Quote {
  readonly id: string;
  readonly supplierLabel: string;
  readonly country: CountryProfile;
  readonly fobUSD: Range;
  readonly moq: number;
  readonly productionDays: number;
  readonly verification: Verification;
}

export interface RankedQuote {
  readonly quote: Quote;
  readonly perUnitMXN: number;
  readonly tariffRate: Range;
  readonly tariffStatus: DataStatus;
  readonly tariffBasis: string;
  readonly leadDays: number;
  readonly riskAdjustedMXN: number;
  readonly flags: readonly string[];
}

/** Un proveedor sin verificar se castiga fuerte: el sistema no lo recomienda si hay alternativas verificadas razonables. */
const VERIFICATION_RISK: Record<Verification, number> = { auditada: 0, documental: 0.05, 'sin verificar': 0.6 };
const VERIFICATIONS: readonly Verification[] = ['auditada', 'documental', 'sin verificar'];
const FX_DEFAULT: Range = { min: 17.6, mode: 18.4, max: 19.6 };
/** Penalización por riesgo en el ranking: 1.0 = un punto de riesgo cuesta 100% del costo. */
export const RISK_AVERSION = 0.35;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Cotizaciones ilustrativas deterministas: una por país que compite en la categoría. */
export function quotesFor(p: SourcingProduct): Quote[] {
  return COUNTRIES.flatMap((c) => {
    const idx = c.priceIndex[p.category];
    if (idx === undefined) return [];
    const jitter = 0.94 + hash(`${p.id}:${c.code}`) * 0.12;
    const mode = p.baseFobUSD * idx * jitter;
    const verification = VERIFICATIONS[Math.floor(hash(`${c.code}:${p.id}:v`) * 3)];
    const num = String(100 + Math.floor(hash(`${p.id}${c.code}n`) * 900));
    return [{
      id: `${c.code}-${num}`,
      supplierLabel: `Fábrica ${c.code}-${num}`,
      country: c,
      fobUSD: { min: mode * 0.95, mode, max: mode * 1.08 },
      moq: c.frontier ? 1000 : 500,
      productionDays: 14 + Math.floor(hash(`${p.id}${c.code}d`) * 14),
      verification,
    }];
  });
}

export function tariffFor(category: string, country: CountryProfile): { rate: Range; status: DataStatus; basis: string } {
  const t = CATEGORY_TARIFFS[category];
  if (!t) return { rate: { min: 0.1, mode: 0.2, max: 0.35 }, status: 'desconocido', basis: 'Categoría sin perfil arancelario' };
  return country.agreement
    ? { rate: t.preferential, status: 'estimado', basis: `Preferencia ${country.agreement} si se acredita origen. ${t.note}` }
    : { rate: t.nonAgreement, status: 'estimado', basis: `Sin tratado con México. ${t.note}` };
}

export function landedInputFor(p: SourcingProduct, q: Quote, units: number): LandedCostInput {
  const tariff = tariffFor(p.category, q.country);
  const kg = units * p.unitWeightKg;
  const f = q.country.freightMXNperKg;
  return {
    units,
    unitPriceUSD: q.fobUSD,
    fxMXNperUSD: FX_DEFAULT,
    samplesMXN: { label: 'Muestras', valueMXN: { min: 1500, mode: 1800, max: 2600 }, status: 'estimado' },
    inspectionMXN: { label: 'Inspección pre-embarque', valueMXN: { min: 3000, mode: 3500, max: 4500 }, status: 'estimado' },
    packagingMXN: { label: 'Embalaje de exportación', valueMXN: { min: units * 1.2, mode: units * 1.5, max: units * 2 }, status: 'estimado' },
    freightMXN: { label: `Flete ${q.country.port}`, valueMXN: { min: kg * f.min, mode: kg * f.mode, max: kg * f.max }, status: 'estimado' },
    insuranceRate: 0.004,
    tariffRate: { value: tariff.rate, status: tariff.status },
    brokerMXN: { label: 'Agente aduanal', valueMXN: { min: 5500, mode: 6500, max: 8000 }, status: 'estimado' },
    storageMXN: { label: 'Almacenaje', valueMXN: { min: 1800, mode: 2400, max: 3200 }, status: 'estimado' },
    lastMileMXN: { label: 'Última milla', valueMXN: { min: units * 5, mode: units * 6, max: units * 8 }, status: 'estimado' },
    feesRate: 0.015,
    contingencyRate: 0.05,
  };
}

export function rankQuotes(p: SourcingProduct, units: number, quotes: readonly Quote[] = quotesFor(p)): RankedQuote[] {
  return quotes
    .map((q) => {
      const tariff = tariffFor(p.category, q.country);
      const perUnit = computeLandedCost(landedInputFor(p, q, Math.max(units, q.moq))).perUnitMXN;
      const risk = Math.min(1, q.country.risk + VERIFICATION_RISK[q.verification]);
      const flags = [
        ...(q.verification === 'sin verificar' ? ['Proveedor sin verificar'] : []),
        ...(units < q.moq ? [`MOQ ${q.moq.toLocaleString('es-MX')} pzs`] : []),
        ...(q.country.risk >= 0.4 ? ['Riesgo país alto'] : []),
      ];
      return {
        quote: q,
        perUnitMXN: perUnit,
        tariffRate: tariff.rate,
        tariffStatus: tariff.status,
        tariffBasis: tariff.basis,
        leadDays: q.productionDays + q.country.transitDays,
        riskAdjustedMXN: perUnit * (1 + RISK_AVERSION * risk),
        flags,
      };
    })
    .sort((a, b) => a.riskAdjustedMXN - b.riskAdjustedMXN);
}
