/**
 * Product Opportunity Score (0–100). SCORE HEURÍSTICO sin calibrar: no es una
 * probabilidad de éxito. Componentes ausentes no se inventan: reducen cobertura.
 */

export type ComponentKey =
  | 'intent'
  | 'trend'
  | 'margin'
  | 'creators'
  | 'localDemand'
  | 'supplier'
  | 'logistics'
  | 'differentiation'
  | 'evidence';

export const WEIGHTS: Record<ComponentKey, number> = {
  intent: 0.2,
  trend: 0.15,
  margin: 0.15,
  creators: 0.1,
  localDemand: 0.1,
  supplier: 0.1,
  logistics: 0.1,
  differentiation: 0.05,
  evidence: 0.05,
};

export const COMPONENT_LABEL: Record<ComponentKey, string> = {
  intent: 'Señales de intención de compra',
  trend: 'Crecimiento y persistencia',
  margin: 'Margen tras costo puesto',
  creators: 'Diversidad/calidad de creadores',
  localDemand: 'Demanda local agregada',
  supplier: 'Confiabilidad de proveedor',
  logistics: 'Viabilidad logística/aduanal',
  differentiation: 'Diferenciación vs saturación',
  evidence: 'Frescura y calidad de evidencia',
};

export type PenaltyKey =
  | 'supplierRisk'
  | 'regulatoryUncertain'
  | 'importCostsUnconfirmed'
  | 'shortLivedTrend'
  | 'vanityOnly'
  | 'singleInfluencer'
  | 'lowQuoteConfidence';

export const PENALTIES: Record<PenaltyKey, { readonly points: number; readonly label: string }> = {
  supplierRisk: { points: 12, label: 'Alto riesgo de proveedor' },
  regulatoryUncertain: { points: 10, label: 'Regulación o clasificación incierta' },
  importCostsUnconfirmed: { points: 8, label: 'Costos de importación no confirmados' },
  shortLivedTrend: { points: 8, label: 'Tendencia de corta duración' },
  vanityOnly: { points: 15, label: 'Evidencia solo de métricas de vanidad' },
  singleInfluencer: { points: 6, label: 'Dependencia de un solo influencer' },
  lowQuoteConfidence: { points: 5, label: 'Baja confianza de inventario/cotización' },
};

export type ComponentValues = Partial<Record<ComponentKey, number | null>>;

export interface OpportunityScore {
  readonly score: number;
  readonly coverage: number;
  readonly calibratedProbability: null;
  readonly contributions: readonly { key: ComponentKey; label: string; value: number | null; points: number }[];
  readonly penalties: readonly { key: PenaltyKey; label: string; points: number }[];
  readonly label: 'Score heurístico sin calibrar';
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function scoreOpportunity(values: ComponentValues, penalties: readonly PenaltyKey[] = []): OpportunityScore {
  const keys = Object.keys(WEIGHTS) as ComponentKey[];
  const contributions = keys.map((key) => {
    const raw = values[key];
    const value = raw === undefined || raw === null ? null : clamp01(raw);
    return { key, label: COMPONENT_LABEL[key], value, points: value === null ? 0 : value * WEIGHTS[key] * 100 };
  });
  const coverage = contributions.filter((c) => c.value !== null).reduce((acc, c) => acc + WEIGHTS[c.key], 0);
  const applied = [...new Set(penalties)].map((key) => ({ key, label: PENALTIES[key].label, points: PENALTIES[key].points }));
  const gross = contributions.reduce((acc, c) => acc + c.points, 0);
  const net = gross - applied.reduce((acc, p) => acc + p.points, 0);
  return {
    score: Math.round(Math.max(0, Math.min(100, net))),
    coverage,
    calibratedProbability: null,
    contributions,
    penalties: applied,
    label: 'Score heurístico sin calibrar',
  };
}
