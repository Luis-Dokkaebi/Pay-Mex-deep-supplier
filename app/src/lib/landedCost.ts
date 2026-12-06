/**
 * Costo total puesto en destino (landed cost) para importación China → México.
 *
 * Las tasas fiscales viven en un perfil versionado (`TaxProfile`). Los valores por
 * defecto son SUPUESTOS DE TRABAJO y deben validarse con agente aduanal: la fracción
 * arancelaria, el arancel (IGI) y regulaciones no arancelarias dependen del producto.
 */
import { createRng, fixed, sampleTriangular, summarize, type Range, type Summary } from './rng';

export type DataStatus = 'confirmado' | 'estimado' | 'desconocido';

export interface TaxProfile {
  readonly version: string;
  readonly validFrom: string;
  readonly ivaRate: number;
  readonly dtaRate: number;
  readonly note: string;
}

export const TAX_PROFILE_MX_DEFAULT: TaxProfile = {
  version: 'mx-tax-2026.12-supuesto',
  validFrom: '2026-12-01',
  ivaRate: 0.16,
  dtaRate: 0.008,
  note: 'IVA 16% y DTA 8 al millar como supuestos de trabajo. Requiere validación aduanal por fracción arancelaria.',
};

export interface CostInput {
  readonly label: string;
  readonly valueMXN: Range;
  readonly status: DataStatus;
}

export interface LandedCostInput {
  readonly units: number;
  readonly unitPriceUSD: Range;
  readonly fxMXNperUSD: Range;
  readonly samplesMXN: CostInput;
  readonly inspectionMXN: CostInput;
  readonly packagingMXN: CostInput;
  readonly freightMXN: CostInput;
  readonly insuranceRate: number;
  readonly tariffRate: { readonly value: Range; readonly status: DataStatus };
  readonly brokerMXN: CostInput;
  readonly storageMXN: CostInput;
  readonly lastMileMXN: CostInput;
  readonly feesRate: number;
  readonly contingencyRate: number;
}

export interface CostLine {
  readonly key: string;
  readonly label: string;
  readonly amountMXN: number;
  readonly status: DataStatus;
  readonly basis: string;
}

export interface LandedCostBreakdown {
  readonly lines: readonly CostLine[];
  readonly customsValueMXN: number;
  readonly totalMXN: number;
  readonly perUnitMXN: number;
  readonly unknownCritical: readonly string[];
  readonly taxProfile: TaxProfile;
}

type Picker = (range: Range) => number;

const mode: Picker = (range) => range.mode;

const CRITICAL_KEYS = new Set(['product', 'freight', 'tariff', 'broker']);

function line(key: string, label: string, amountMXN: number, status: DataStatus, basis: string): CostLine {
  return { key, label, amountMXN, status, basis };
}

/** Calcula el desglose con un selector de valores (moda o muestra aleatoria). */
export function computeLandedCost(
  input: LandedCostInput,
  pick: Picker = mode,
  tax: TaxProfile = TAX_PROFILE_MX_DEFAULT,
): LandedCostBreakdown {
  if (input.units <= 0) throw new Error('units debe ser mayor que 0');
  const fx = pick(input.fxMXNperUSD);
  const productMXN = pick(input.unitPriceUSD) * fx * input.units;
  const freight = pick(input.freightMXN.valueMXN);
  const insurance = (productMXN + freight) * input.insuranceRate;
  const customsValue = productMXN + freight + insurance;
  const tariffRate = pick(input.tariffRate.value);
  const tariff = customsValue * tariffRate;
  const dta = customsValue * tax.dtaRate;
  const iva = (customsValue + tariff + dta) * tax.ivaRate;

  const fixedLines: readonly [string, CostInput][] = [
    ['samples', input.samplesMXN],
    ['inspection', input.inspectionMXN],
    ['packaging', input.packagingMXN],
  ];
  const postLines: readonly [string, CostInput][] = [
    ['broker', input.brokerMXN],
    ['storage', input.storageMXN],
    ['lastMile', input.lastMileMXN],
  ];

  const base: CostLine[] = [
    line('product', 'Precio de producto', productMXN, 'estimado', `${input.units} u × precio USD × TC`),
    ...fixedLines.map(([k, c]) => line(k, c.label, pick(c.valueMXN), c.status, 'cotización / supuesto')),
    line('freight', input.freightMXN.label, freight, input.freightMXN.status, 'cotización de flete'),
    line('insurance', 'Seguro de carga', insurance, 'estimado', `${(input.insuranceRate * 100).toFixed(2)}% de producto + flete`),
    line('tariff', 'Arancel (IGI)', tariff, input.tariffRate.status, `${(tariffRate * 100).toFixed(1)}% sobre valor en aduana`),
    line('dta', 'DTA', dta, 'estimado', `${(tax.dtaRate * 1000).toFixed(0)} al millar · perfil ${tax.version}`),
    line('iva', 'IVA de importación', iva, 'estimado', `${(tax.ivaRate * 100).toFixed(0)}% sobre valor aduana + IGI + DTA`),
    ...postLines.map(([k, c]) => line(k, c.label, pick(c.valueMXN), c.status, 'cotización / supuesto')),
  ];

  const subtotal = base.reduce((acc, l) => acc + l.amountMXN, 0);
  const fees = subtotal * input.feesRate;
  const contingency = (subtotal + fees) * input.contingencyRate;
  const lines = [
    ...base,
    line('fees', 'Comisiones', fees, 'estimado', `${(input.feesRate * 100).toFixed(1)}% del subtotal`),
    line('contingency', 'Contingencia', contingency, 'estimado', `${(input.contingencyRate * 100).toFixed(1)}% de reserva`),
  ];
  const totalMXN = lines.reduce((acc, l) => acc + l.amountMXN, 0);
  const unknownCritical = lines
    .filter((l) => CRITICAL_KEYS.has(l.key) && l.status === 'desconocido')
    .map((l) => l.label);

  return {
    lines,
    customsValueMXN: customsValue,
    totalMXN,
    perUnitMXN: totalMXN / input.units,
    unknownCritical,
    taxProfile: tax,
  };
}

export interface MarginScenario {
  readonly costPerUnit: Summary;
  readonly marginPct: Summary;
  readonly probLossOrBelowFloor: number;
  readonly iterations: number;
  readonly seed: number;
}

/**
 * Monte Carlo de costo unitario y margen. El precio de venta también es un rango
 * (supuesto del cliente). Devuelve percentiles, no una "probabilidad de éxito".
 */
export function simulateMargin(
  input: LandedCostInput,
  sellPriceMXN: Range,
  marginFloorPct: number,
  iterations = 2000,
  seed = 42,
): MarginScenario {
  const rng = createRng(seed);
  const pick: Picker = (r) => sampleTriangular(rng, r);
  const costs: number[] = [];
  const margins: number[] = [];
  let below = 0;
  for (let i = 0; i < iterations; i += 1) {
    const unit = computeLandedCost(input, pick).perUnitMXN;
    const price = sampleTriangular(rng, sellPriceMXN);
    const margin = (price - unit) / price;
    costs.push(unit);
    margins.push(margin * 100);
    if (margin * 100 < marginFloorPct) below += 1;
  }
  return {
    costPerUnit: summarize(costs),
    marginPct: summarize(margins),
    probLossOrBelowFloor: below / iterations,
    iterations,
    seed,
  };
}

export { fixed };
