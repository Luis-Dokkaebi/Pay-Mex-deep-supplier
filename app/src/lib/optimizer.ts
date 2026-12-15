/**
 * Transaction Optimizer: compara alternativas (proveedor × ruta × cantidad) con
 * restricciones duras y una función objetivo ajustada por riesgo:
 *
 *   costo esperado + λ1·riesgo + λ2·retraso + λ3·costo de capital + λ4·calidad
 *
 * Devuelve la frontera de Pareto y etiquetas de alternativa: menor costo, menor
 * tiempo, menor riesgo y mejor equilibrio. Nunca elige "el más barato" a ciegas.
 */

export interface Alternative {
  readonly id: string;
  readonly supplierId: string;
  readonly route: string;
  readonly units: number;
  readonly unitCostMXN: number;
  readonly leadTimeDays: number;
  readonly leadTimeStdDays: number;
  readonly failureRisk: number;
  readonly defectRate: number;
  readonly moq: number;
  readonly supplierVerified: boolean;
}

export interface Constraints {
  readonly budgetMXN: number;
  readonly deadlineDays: number;
  readonly maxFailureRisk: number;
  readonly maxDefectRate: number;
  readonly requireVerifiedSupplier: boolean;
}

export interface Lambdas {
  readonly risk: number;
  readonly delay: number;
  readonly capital: number;
  readonly quality: number;
}

export const DEFAULT_LAMBDAS: Lambdas = { risk: 1, delay: 1, capital: 1, quality: 1 };

/** Costo de capital anual supuesto (configurable por cliente). */
export const ANNUAL_CAPITAL_RATE = 0.18;
/** Penalización por día de retraso esperado, como fracción del valor del pedido. */
export const DELAY_PENALTY_PER_DAY = 0.002;

export interface EvaluatedAlternative extends Alternative {
  readonly totalMXN: number;
  readonly feasible: boolean;
  readonly violations: readonly string[];
  readonly components: {
    readonly expectedCost: number;
    readonly riskCost: number;
    readonly delayCost: number;
    readonly capitalCost: number;
    readonly qualityCost: number;
  };
  readonly objective: number;
}

function violationsFor(a: Alternative, c: Constraints, total: number): string[] {
  const out: string[] = [];
  if (a.units < a.moq) out.push(`Cantidad ${a.units} < MOQ ${a.moq}`);
  if (total > c.budgetMXN) out.push('Excede presupuesto');
  if (a.leadTimeDays + a.leadTimeStdDays > c.deadlineDays) out.push('Riesgo de no llegar a fecha límite (p84)');
  if (a.failureRisk > c.maxFailureRisk) out.push('Riesgo de incumplimiento sobre límite');
  if (a.defectRate > c.maxDefectRate) out.push('Tasa de defectos sobre límite');
  if (c.requireVerifiedSupplier && !a.supplierVerified) out.push('Proveedor sin verificación mínima');
  return out;
}

export function evaluate(a: Alternative, c: Constraints, l: Lambdas = DEFAULT_LAMBDAS): EvaluatedAlternative {
  const total = a.unitCostMXN * a.units;
  const lateDays = Math.max(0, a.leadTimeDays + a.leadTimeStdDays - c.deadlineDays);
  const components = {
    expectedCost: total,
    riskCost: l.risk * a.failureRisk * total,
    delayCost: l.delay * lateDays * DELAY_PENALTY_PER_DAY * total,
    capitalCost: l.capital * total * ANNUAL_CAPITAL_RATE * (a.leadTimeDays / 365),
    qualityCost: l.quality * a.defectRate * total,
  };
  const violations = violationsFor(a, c, total);
  const objective = Object.values(components).reduce((acc, v) => acc + v, 0);
  return { ...a, totalMXN: total, feasible: violations.length === 0, violations, components, objective };
}

/** a domina a b si no es peor en ningún objetivo y es mejor en al menos uno. */
export function dominates(a: EvaluatedAlternative, b: EvaluatedAlternative): boolean {
  const ao = [a.unitCostMXN, a.leadTimeDays, a.failureRisk];
  const bo = [b.unitCostMXN, b.leadTimeDays, b.failureRisk];
  const noWorse = ao.every((v, i) => v <= bo[i]);
  const better = ao.some((v, i) => v < bo[i]);
  return noWorse && better;
}

export function paretoFront(items: readonly EvaluatedAlternative[]): EvaluatedAlternative[] {
  return items.filter((a) => !items.some((b) => b !== a && dominates(b, a)));
}

export type Pick = 'menor_costo' | 'menor_tiempo' | 'menor_riesgo' | 'mejor_equilibrio';

export interface OptimizationResult {
  readonly evaluated: readonly EvaluatedAlternative[];
  readonly feasible: readonly EvaluatedAlternative[];
  readonly pareto: readonly EvaluatedAlternative[];
  readonly picks: Partial<Record<Pick, EvaluatedAlternative>>;
  readonly recommended: EvaluatedAlternative | null;
  readonly explanation: string;
}

function minBy<T>(items: readonly T[], f: (t: T) => number): T | undefined {
  return items.reduce<T | undefined>((best, x) => (best === undefined || f(x) < f(best) ? x : best), undefined);
}

export function optimize(
  alternatives: readonly Alternative[],
  constraints: Constraints,
  lambdas: Lambdas = DEFAULT_LAMBDAS,
): OptimizationResult {
  const evaluated = alternatives.map((a) => evaluate(a, constraints, lambdas));
  const feasible = evaluated.filter((e) => e.feasible);
  const pareto = paretoFront(feasible);
  const picks: Partial<Record<Pick, EvaluatedAlternative>> = {
    menor_costo: minBy(feasible, (e) => e.unitCostMXN),
    menor_tiempo: minBy(feasible, (e) => e.leadTimeDays),
    menor_riesgo: minBy(feasible, (e) => e.failureRisk),
    mejor_equilibrio: minBy(feasible, (e) => e.objective / e.units),
  };
  const recommended = picks.mejor_equilibrio ?? null;
  const cheapest = picks.menor_costo;
  let explanation = 'Ninguna alternativa cumple las restricciones duras.';
  if (recommended && cheapest && recommended.id !== cheapest.id) {
    explanation =
      `Gana ${recommended.id} por menor costo ajustado por riesgo. ` +
      `${cheapest.id} es más barato por unidad, pero su riesgo, retraso o calidad elevan el costo total esperado.`;
  } else if (recommended) {
    explanation = `Gana ${recommended.id}: menor costo unitario y menor costo ajustado por riesgo entre las factibles.`;
  }
  return { evaluated, feasible, pareto, picks, recommended, explanation };
}
