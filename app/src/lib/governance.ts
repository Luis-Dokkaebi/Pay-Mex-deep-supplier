/**
 * Gobernanza de autoevolución controlada (champion / challenger).
 *
 * Ciclo: candidato → backtest → shadow → canary → champion, con rollback inmediato.
 * La promoción solo ocurre si el candidato supera umbrales predefinidos frente al
 * champion. Los agentes no pueden cambiar permisos ni límites de gasto desde aquí.
 */

export type Stage = 'candidate' | 'backtested' | 'shadow' | 'canary' | 'champion' | 'retired' | 'rejected';

export interface Metrics {
  /** Error absoluto medio de costo real vs estimado (%). Menor es mejor. */
  readonly costErrorPct: number;
  /** Margen realizado medio (%). Mayor es mejor. */
  readonly realizedMarginPct: number;
  /** Entregas a tiempo (0–1). Mayor es mejor. */
  readonly onTimeRate: number;
  /** Tamaño de muestra que sustenta las métricas. */
  readonly sampleSize: number;
}

export interface PolicyVersion {
  readonly id: string;
  readonly description: string;
  readonly stage: Stage;
  readonly metrics: Metrics | null;
  readonly history: readonly { readonly stage: Stage; readonly at: string; readonly note: string }[];
}

export interface PromotionThresholds {
  readonly minSampleSize: number;
  readonly maxCostErrorDelta: number;
  readonly minMarginDelta: number;
  readonly minOnTimeDelta: number;
}

export const DEFAULT_THRESHOLDS: PromotionThresholds = {
  minSampleSize: 30,
  maxCostErrorDelta: -0.5,
  minMarginDelta: 0,
  minOnTimeDelta: 0,
};

export interface Registry {
  readonly versions: readonly PolicyVersion[];
  readonly championId: string;
}

const NEXT: Partial<Record<Stage, Stage>> = {
  candidate: 'backtested',
  backtested: 'shadow',
  shadow: 'canary',
  canary: 'champion',
};

function withStage(v: PolicyVersion, stage: Stage, at: string, note: string): PolicyVersion {
  return { ...v, stage, history: [...v.history, { stage, at, note }] };
}

function replace(reg: Registry, updated: PolicyVersion): Registry {
  return { ...reg, versions: reg.versions.map((v) => (v.id === updated.id ? updated : v)) };
}

export function find(reg: Registry, id: string): PolicyVersion {
  const v = reg.versions.find((x) => x.id === id);
  if (!v) throw new Error(`Versión ${id} no existe`);
  return v;
}

export interface GateResult {
  readonly pass: boolean;
  readonly reasons: readonly string[];
}

export function promotionGate(challenger: Metrics | null, champion: Metrics | null, t: PromotionThresholds): GateResult {
  if (!challenger) return { pass: false, reasons: ['Sin métricas medidas del candidato.'] };
  const reasons: string[] = [];
  if (challenger.sampleSize < t.minSampleSize) reasons.push(`Muestra ${challenger.sampleSize} < ${t.minSampleSize}.`);
  if (champion) {
    const dErr = challenger.costErrorPct - champion.costErrorPct;
    const dMargin = challenger.realizedMarginPct - champion.realizedMarginPct;
    const dOnTime = challenger.onTimeRate - champion.onTimeRate;
    if (dErr > t.maxCostErrorDelta) reasons.push(`Error de costo no mejora lo suficiente (Δ ${dErr.toFixed(2)} pp).`);
    if (dMargin < t.minMarginDelta) reasons.push(`Margen empeora (Δ ${dMargin.toFixed(2)} pp).`);
    if (dOnTime < t.minOnTimeDelta) reasons.push(`Entrega a tiempo empeora (Δ ${(dOnTime * 100).toFixed(1)} pp).`);
  }
  return { pass: reasons.length === 0, reasons };
}

/** Avanza una etapa. El paso canary → champion exige pasar el gate y retira al champion previo. */
export function advance(
  reg: Registry,
  id: string,
  at: string,
  t: PromotionThresholds = DEFAULT_THRESHOLDS,
): { registry: Registry; gate: GateResult } {
  const v = find(reg, id);
  const next = NEXT[v.stage];
  if (!next) return { registry: reg, gate: { pass: false, reasons: [`Etapa ${v.stage} no avanza.`] } };
  if (next === 'champion') {
    const champion = find(reg, reg.championId);
    const gate = promotionGate(v.metrics, champion.metrics, t);
    if (!gate.pass) return { registry: reg, gate };
    const retired = withStage(champion, 'retired', at, `Reemplazada por ${id}`);
    const promoted = withStage(v, 'champion', at, 'Promovida tras superar umbrales');
    return { registry: { ...replace(replace(reg, retired), promoted), championId: id }, gate };
  }
  return { registry: replace(reg, withStage(v, next, at, `Avanza a ${next}`)), gate: { pass: true, reasons: [] } };
}

export function reject(reg: Registry, id: string, at: string, note: string): Registry {
  return replace(reg, withStage(find(reg, id), 'rejected', at, note));
}

/** Rollback inmediato: restaura la versión retirada más reciente como champion. */
export function rollback(reg: Registry, at: string): Registry {
  const current = find(reg, reg.championId);
  const previous = [...reg.versions]
    .filter((v) => v.stage === 'retired')
    .sort((a, b) => (a.history.at(-1)?.at ?? '').localeCompare(b.history.at(-1)?.at ?? ''))
    .at(-1);
  if (!previous) throw new Error('No hay versión previa para rollback');
  const demoted = withStage(current, 'rejected', at, 'Rollback');
  const restored = withStage(previous, 'champion', at, 'Restaurada por rollback');
  return { ...replace(replace(reg, demoted), restored), championId: previous.id };
}
