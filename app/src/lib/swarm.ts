/**
 * Enjambre de evaluación de compra (Supplier & Landed-Cost Swarm).
 *
 * Construye un DAG con dependencias reales entre agentes. Cada tarea ejecuta un
 * motor determinista local (costo puesto, optimizador, Monte Carlo, política).
 * Los subagentes de identidad se crean BAJO DEMANDA: uno por proveedor candidato.
 * La latencia de cada tarea es SIMULADA (no hay APIs externas conectadas).
 */
import {
  DEFAULT_UNITS,
  DEMO_DATA_AS_OF,
  DEMO_SIGNALS,
  DEMO_TODAY,
  ROUTES,
  SUPPLIERS,
  alternativesFor,
  buildLandedInput,
  isVerified,
  quoteExpiresInDays,
  type Product,
  type Supplier,
} from '../data/demo';
import type { TaskOutput, TaskSpec } from './dag';
import { decide, type PolicyDecision } from './decisionPolicy';
import { computeLandedCost, simulateMargin, type LandedCostBreakdown, type MarginScenario } from './landedCost';
import { optimize, type Constraints, type OptimizationResult } from './optimizer';
import { createRng } from './rng';
import { aggregateByState, type StateAggregate } from './signals';

export interface SwarmConfig {
  readonly stateCode: string;
  readonly units: number;
  readonly marginFloorPct: number;
  readonly riskLimit: number;
  readonly constraints: Constraints;
  /** Latencia simulada máxima por tarea (ms). 0 en pruebas. */
  readonly maxLatencyMs: number;
  readonly seed: number;
}

export const DEFAULT_SWARM_CONFIG: SwarmConfig = {
  stateCode: 'CDMX',
  units: DEFAULT_UNITS,
  marginFloorPct: 25,
  riskLimit: 0.15,
  constraints: { budgetMXN: 400_000, deadlineDays: 60, maxFailureRisk: 0.1, maxDefectRate: 0.05, requireVerifiedSupplier: true },
  maxLatencyMs: 900,
  seed: 11,
};

export interface Dossier {
  readonly productId: string;
  readonly stateCode: string;
  readonly signals: StateAggregate;
  readonly optimization: OptimizationResult;
  readonly landed: LandedCostBreakdown | null;
  readonly margin: MarginScenario | null;
  readonly stress: { readonly marginP50Pct: number; readonly note: string } | null;
  readonly decision: PolicyDecision;
  readonly sources: readonly string[];
  readonly generatedAt: string;
}

const STRESS_FX = 1.08;
const STRESS_FREIGHT = 1.3;
const DATA_FRESHNESS_DAYS = Math.round((Date.parse(DEMO_TODAY) - Date.parse(DEMO_DATA_AS_OF)) / 86_400_000);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

type Inputs = Readonly<Record<string, unknown>>;

function spec(
  id: string,
  agent: string,
  label: string,
  deps: readonly string[],
  work: (inputs: Inputs) => TaskOutput,
  latency: () => number,
  kind: TaskSpec['kind'] = 'work',
  cost = 1,
): TaskSpec {
  return {
    id,
    agent,
    label,
    kind,
    deps,
    cost,
    timeoutMs: 5_000,
    maxRetries: 1,
    run: async (inputs) => {
      await sleep(latency());
      return work(inputs);
    },
  };
}

function supplierFor(id: string): Supplier {
  const s = SUPPLIERS.find((x) => x.id === id);
  if (!s) throw new Error(`Proveedor ${id} desconocido`);
  return s;
}

function landedFor(product: Product, opt: OptimizationResult, units: number): LandedCostBreakdown | null {
  const rec = opt.recommended;
  if (!rec) return null;
  const route = ROUTES.find((r) => r.label === rec.route) ?? ROUTES[0];
  return computeLandedCost(buildLandedInput(product, supplierFor(rec.supplierId), route, units));
}

export function buildSwarm(product: Product, cfg: SwarmConfig = DEFAULT_SWARM_CONFIG): TaskSpec[] {
  const rng = createRng(cfg.seed);
  const latency = (): number => Math.round(cfg.maxLatencyMs * (0.25 + 0.75 * rng()));
  const candidates = SUPPLIERS.filter((s) => s.products.includes(product.id));
  const identityIds = candidates.map((s) => `identity:${s.id}`);
  const S = (id: string, agent: string, label: string, deps: readonly string[], work: (i: Inputs) => TaskOutput, kind?: TaskSpec['kind']): TaskSpec =>
    spec(id, agent, label, deps, work, latency, kind);

  const routeFor = (opt: OptimizationResult) => ROUTES.find((r) => r.label === opt.recommended?.route) ?? ROUTES[0];

  return [
    S('plan', 'Planner', 'Descomponer objetivo en tareas', [], () => ({
      value: { subagents: candidates.length, note: `${candidates.length} subagentes de identidad bajo demanda` },
    })),
    S('signals', 'Influencer & Market Agent', 'Agregar señales por estado', ['plan'], () => ({
      value: aggregateByState(DEMO_SIGNALS.filter((s) => s.productId === product.id), cfg.stateCode),
    })),
    S('discovery', 'Supplier Discovery', 'Listar proveedores candidatos', ['plan'], () => ({ value: candidates.map((c) => c.id) })),
    ...candidates.map((s) =>
      S(`identity:${s.id}`, 'Supplier Identity (subagente efímero)', `Verificar identidad de ${s.name}`, ['discovery'], () => ({
        value: { id: s.id, verified: isVerified(s), evidence: s.evidence, method: s.verificationMethod },
      })),
    ),
    S('quotes', 'Quote Normalizer', 'Normalizar cotizaciones a MXN/unidad puesta', ['discovery'], () => ({
      value: alternativesFor(product, cfg.units),
    })),
    S('quality', 'Quality Agent', 'Evaluar defectos y certificaciones', ['discovery'], () => ({
      value: candidates.map((s) => ({ id: s.id, defectRate: s.defectRate })),
    })),
    S('fx', 'FX Agent', 'Estimar exposición cambiaria', ['plan'], () => ({ value: { range: 'triangular 17.6 / 18.4 / 19.6 (supuesto)' } })),
    S('customs', 'Customs Agent', 'Clasificar requisitos y arancel', ['plan'], () => ({
      value: { tariffStatus: product.tariff.status, regulatoryUncertain: product.regulatoryUncertain },
    })),
    S('logistics', 'Logistics Agent', 'Cotizar rutas y tiempos', ['plan'], () => ({ value: ROUTES.map((r) => r.label) })),
    S('optimizer', 'Transaction Optimizer', 'Frontera de Pareto y mejor equilibrio', ['quotes', 'quality', 'fx', 'customs', 'logistics', ...identityIds], (i) => ({
      value: optimize(i.quotes as ReturnType<typeof alternativesFor>, cfg.constraints),
    })),
    S('montecarlo', 'Landed-Cost Monte Carlo', 'Simular costo y margen (2,000 escenarios)', ['optimizer'], (i) => {
      const opt = i.optimizer as OptimizationResult;
      if (!opt.recommended) return { value: null };
      const input = buildLandedInput(product, supplierFor(opt.recommended.supplierId), routeFor(opt), cfg.units);
      return { value: simulateMargin(input, product.sellPriceMXN, cfg.marginFloorPct) };
    }),
    S('risk', 'Risk Agent', 'Fraude, concentración y disrupción', ['optimizer', ...identityIds], (i) => {
      const opt = i.optimizer as OptimizationResult;
      const concentration = opt.feasible.length <= 1 ? 0.05 : 0;
      return { value: { score: (opt.recommended?.failureRisk ?? 1) + concentration } };
    }),
    S('verifier', 'Evidence Verifier', 'Validar cálculos, fuentes y contradicciones', ['optimizer', 'montecarlo', 'signals', 'risk'], (i) => {
      const opt = i.optimizer as OptimizationResult;
      const mc = i.montecarlo as MarginScenario | null;
      const landed = landedFor(product, opt, cfg.units);
      if (opt.recommended && !opt.recommended.supplierVerified) {
        return { value: null, blocked: 'Contradicción: recomendación con proveedor no verificado.' };
      }
      if (landed) {
        const sum = landed.lines.reduce((a, l) => a + l.amountMXN, 0);
        if (Math.abs(sum - landed.totalMXN) > 0.01) return { value: null, blocked: 'Desglose no suma el total.' };
      }
      if (mc && !Number.isFinite(mc.marginPct.p50)) return { value: null, blocked: 'Margen no numérico.' };
      return { value: { checks: ['proveedor recomendado verificado', 'desglose cuadra', 'margen numérico'], landed } };
    }, 'verify'),
    S('critic', 'Critic Agent', `Escenario adverso: TC +${Math.round((STRESS_FX - 1) * 100)}%, flete +${Math.round((STRESS_FREIGHT - 1) * 100)}%`, ['verifier', 'montecarlo'], (i) => {
      const mc = i.montecarlo as MarginScenario | null;
      if (!mc) return { value: null };
      const v = i.verifier as { landed: LandedCostBreakdown | null };
      const unit = v.landed?.perUnitMXN ?? mc.costPerUnit.p50;
      const freightShare = (v.landed?.lines.find((l) => l.key === 'freight')?.amountMXN ?? 0) / (v.landed?.totalMXN || 1);
      const stressed = unit * (1 + (STRESS_FX - 1) * (1 - freightShare) + (STRESS_FREIGHT - 1) * freightShare);
      const p50 = ((product.sellPriceMXN.mode - stressed) / product.sellPriceMXN.mode) * 100;
      return { value: { marginP50Pct: p50, note: 'Estrés aplicado al plan recomendado (precio de venta modal).' } };
    }, 'critic'),
    S('policy', 'Policy Manager', 'BUY / WAIT / NEGOTIATE', ['critic', 'verifier', 'signals', 'customs', 'risk', 'montecarlo', 'optimizer'], (i) => {
      const opt = i.optimizer as OptimizationResult;
      const mc = i.montecarlo as MarginScenario | null;
      const risk = i.risk as { score: number };
      const v = i.verifier as { landed: LandedCostBreakdown | null };
      const rec = opt.recommended;
      const decision = decide({
        supplierVerified: rec?.supplierVerified ?? false,
        unknownCriticalCosts: v.landed?.unknownCritical ?? ['Sin alternativa factible'],
        regulatoryUncertain: product.regulatoryUncertain,
        marginP50Pct: mc?.marginPct.p50 ?? -100,
        marginP5Pct: mc?.marginPct.p5 ?? -100,
        marginFloorPct: cfg.marginFloorPct,
        riskScore: risk.score,
        riskLimit: cfg.riskLimit,
        trendGrowth: product.trend.growth,
        trendPersistenceWeeks: product.trend.persistenceWeeks,
        priceTrend30dPct: product.trend.priceTrend30dPct,
        units: cfg.units,
        moq: rec?.moq ?? 0,
        volumeDiscountNextTierPct: product.nextTierDiscountPct,
        quoteExpiresInDays: rec ? quoteExpiresInDays(supplierFor(rec.supplierId)) : 0,
        daysToCustomerDeadline: cfg.constraints.deadlineDays,
        leadTimeDays: rec?.leadTimeDays ?? 999,
        dataFreshnessDays: DATA_FRESHNESS_DAYS,
        alternativeSupplierAvailable: opt.feasible.length > 1,
      });
      return { value: decision };
    }),
    S('dossier', 'Generator', 'Generar expediente auditable', ['policy', 'signals', 'optimizer', 'montecarlo', 'critic', 'verifier'], (i) => {
      const dossier: Dossier = {
        productId: product.id,
        stateCode: cfg.stateCode,
        signals: i.signals as StateAggregate,
        optimization: i.optimizer as OptimizationResult,
        landed: (i.verifier as { landed: LandedCostBreakdown | null }).landed,
        margin: i.montecarlo as MarginScenario | null,
        stress: i.critic as Dossier['stress'],
        decision: i.policy as PolicyDecision,
        sources: [
          `Señales: conjunto de ejemplo capturado ${DEMO_DATA_AS_OF} (SIMULACIÓN)`,
          'Cotizaciones: proveedores ficticios (SIMULACIÓN)',
          'Perfil fiscal: supuestos versionados — requiere validación aduanal',
        ],
        generatedAt: DEMO_TODAY,
      };
      return { value: dossier };
    }),
  ];
}
