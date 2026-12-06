/**
 * Política BUY / WAIT / NEGOTIATE (heurística v1, versionada).
 *
 * Salida = recomendación explicada con razones, faltantes y condiciones de cambio.
 * Nunca ejecuta compras: toda compra real requiere aprobación humana explícita.
 */

export type Action = 'BUY_NOW' | 'WAIT' | 'NEGOTIATE' | 'CHANGE_SUPPLIER' | 'CHANGE_QUANTITY' | 'DO_NOT_BUY';

export interface PolicyInput {
  readonly supplierVerified: boolean;
  readonly unknownCriticalCosts: readonly string[];
  readonly regulatoryUncertain: boolean;
  readonly marginP50Pct: number;
  readonly marginP5Pct: number;
  readonly marginFloorPct: number;
  readonly riskScore: number;
  readonly riskLimit: number;
  readonly trendGrowth: number;
  readonly trendPersistenceWeeks: number;
  readonly priceTrend30dPct: number;
  readonly units: number;
  readonly moq: number;
  readonly volumeDiscountNextTierPct: number;
  readonly quoteExpiresInDays: number;
  readonly daysToCustomerDeadline: number;
  readonly leadTimeDays: number;
  readonly dataFreshnessDays: number;
  readonly alternativeSupplierAvailable: boolean;
}

export interface PolicyDecision {
  readonly action: Action;
  readonly policyVersion: string;
  readonly mainReason: string;
  readonly reasons: readonly string[];
  readonly blockers: readonly string[];
  readonly missingData: readonly string[];
  readonly flipConditions: readonly string[];
  readonly confidence: 'baja' | 'media' | 'alta';
  readonly requiresHumanApproval: true;
}

export const POLICY_VERSION = 'bwn-heuristic-1.0.0';

/** Umbrales nombrados (no números mágicos). */
export const STALE_DATA_DAYS = 14;
export const FALLING_PRICE_PCT = -5;
export const MIN_TREND_WEEKS = 3;
export const NEGOTIATE_DISCOUNT_PCT = 4;

function hardBlockers(i: PolicyInput): string[] {
  const out: string[] = [];
  if (!i.supplierVerified) out.push('Proveedor no supera verificación mínima.');
  if (i.unknownCriticalCosts.length > 0) out.push(`Costos críticos desconocidos: ${i.unknownCriticalCosts.join(', ')}.`);
  if (i.regulatoryUncertain) out.push('Clasificación/regulación con incertidumbre crítica sin resolver.');
  if (i.riskScore > i.riskLimit) out.push(`Riesgo ${i.riskScore.toFixed(2)} supera límite ${i.riskLimit.toFixed(2)}.`);
  if (i.marginP50Pct < i.marginFloorPct) out.push(`Margen esperado ${i.marginP50Pct.toFixed(1)}% bajo umbral ${i.marginFloorPct}%.`);
  return out;
}

function confidenceOf(i: PolicyInput): PolicyDecision['confidence'] {
  if (i.dataFreshnessDays > STALE_DATA_DAYS || i.trendPersistenceWeeks < MIN_TREND_WEEKS) return 'baja';
  if (i.marginP5Pct < i.marginFloorPct) return 'media';
  return 'alta';
}

function missingOf(i: PolicyInput): string[] {
  const out: string[] = [];
  if (i.dataFreshnessDays > STALE_DATA_DAYS) out.push(`Datos con ${i.dataFreshnessDays} días de antigüedad: actualizar cotización y señales.`);
  if (i.unknownCriticalCosts.length > 0) out.push('Cotizaciones confirmadas de componentes críticos.');
  if (!i.supplierVerified) out.push('Evidencia de identidad y existencia del proveedor.');
  return out;
}

function base(i: PolicyInput, action: Action, mainReason: string, extra: Partial<PolicyDecision> = {}): PolicyDecision {
  return {
    action,
    policyVersion: POLICY_VERSION,
    mainReason,
    reasons: extra.reasons ?? [mainReason],
    blockers: extra.blockers ?? [],
    missingData: missingOf(i),
    flipConditions: extra.flipConditions ?? [],
    confidence: confidenceOf(i),
    requiresHumanApproval: true,
  };
}

export function decide(i: PolicyInput): PolicyDecision {
  const blockers = hardBlockers(i);
  if (blockers.length > 0) {
    const supplierOnly = blockers.length === 1 && !i.supplierVerified && i.alternativeSupplierAvailable;
    if (supplierOnly) {
      return base(i, 'CHANGE_SUPPLIER', 'Proveedor actual sin verificación; existe alternativa.', {
        blockers,
        flipConditions: ['Proveedor actual entrega evidencia de verificación.'],
      });
    }
    return base(i, 'DO_NOT_BUY', blockers[0], {
      reasons: blockers,
      blockers,
      flipConditions: ['Resolver todos los bloqueos listados y recalcular.'],
    });
  }
  if (i.units < i.moq) {
    return base(i, 'CHANGE_QUANTITY', `Cantidad ${i.units} bajo MOQ ${i.moq}.`, {
      flipConditions: [`Subir a ≥ ${i.moq} unidades o negociar MOQ.`],
    });
  }
  const timeSlack = i.daysToCustomerDeadline - i.leadTimeDays;
  const weakTrend = i.trendGrowth <= 0 || i.trendPersistenceWeeks < MIN_TREND_WEEKS;
  if (weakTrend && timeSlack > 0) {
    return base(i, 'WAIT', 'Tendencia sin persistencia suficiente; hay holgura de tiempo.', {
      flipConditions: [`Tendencia positiva sostenida ≥ ${MIN_TREND_WEEKS} semanas.`],
    });
  }
  if (i.priceTrend30dPct <= FALLING_PRICE_PCT && timeSlack > 14 && i.quoteExpiresInDays > 7) {
    return base(i, 'WAIT', `Precio cae ${i.priceTrend30dPct}% en 30 días y hay holgura.`, {
      flipConditions: ['Precio se estabiliza o la holgura baja de 14 días.'],
    });
  }
  if (i.volumeDiscountNextTierPct >= NEGOTIATE_DISCOUNT_PCT || i.marginP5Pct < i.marginFloorPct) {
    return base(i, 'NEGOTIATE', 'Margen en escenario adverso bajo umbral o descuento por volumen relevante.', {
      reasons: [
        `Margen p5 ${i.marginP5Pct.toFixed(1)}% vs umbral ${i.marginFloorPct}%.`,
        `Siguiente escala ofrece ${i.volumeDiscountNextTierPct}% de descuento.`,
      ],
      flipConditions: ['Proveedor mejora precio o condiciones de pago.'],
    });
  }
  return base(i, 'BUY_NOW', 'Restricciones cumplidas, margen robusto y tendencia persistente.', {
    flipConditions: [
      `Cotización vence en ${i.quoteExpiresInDays} días.`,
      'Alza de flete o tipo de cambio que lleve margen p5 bajo umbral.',
    ],
  });
}

export const ACTION_LABEL: Record<Action, string> = {
  BUY_NOW: 'Comprar ahora',
  WAIT: 'Esperar',
  NEGOTIATE: 'Negociar',
  CHANGE_SUPPLIER: 'Cambiar proveedor',
  CHANGE_QUANTITY: 'Cambiar cantidad',
  DO_NOT_BUY: 'No comprar',
};
