import { createRng, fixed, percentile, sampleTriangular, summarize } from './rng';
import { TAX_PROFILE_MX_DEFAULT, computeLandedCost, simulateMargin, type LandedCostInput } from './landedCost';
import { dominates, evaluate, optimize, paretoFront, type Alternative, type Constraints } from './optimizer';
import { decide, type PolicyInput } from './decisionPolicy';
import { scoreOpportunity } from './opportunityScore';

const cost = (label: string, v: number, status: 'confirmado' | 'estimado' | 'desconocido' = 'confirmado') => ({
  label,
  valueMXN: fixed(v),
  status,
});

const baseInput: LandedCostInput = {
  units: 100,
  unitPriceUSD: fixed(10),
  fxMXNperUSD: fixed(20),
  samplesMXN: cost('Muestras', 0),
  inspectionMXN: cost('Inspección', 0),
  packagingMXN: cost('Embalaje', 0),
  freightMXN: cost('Flete', 1000),
  insuranceRate: 0,
  tariffRate: { value: fixed(0.1), status: 'confirmado' },
  brokerMXN: cost('Agente', 0),
  storageMXN: cost('Almacenaje', 0),
  lastMileMXN: cost('Última milla', 0),
  feesRate: 0,
  contingencyRate: 0,
};

describe('rng', () => {
  it('is reproducible with the same seed', () => {
    const a = createRng(5);
    const b = createRng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('samples triangular within bounds and returns min on degenerate range', () => {
    const rng = createRng(1);
    for (let i = 0; i < 500; i += 1) {
      const v = sampleTriangular(rng, { min: 1, mode: 2, max: 5 });
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(5);
    }
    expect(sampleTriangular(rng, fixed(3))).toBe(3);
  });
  it('summarizes percentiles', () => {
    const s = summarize([5, 1, 3, 2, 4]);
    expect(s.p50).toBe(3);
    expect(s.mean).toBe(3);
    expect(percentile([], 50)).toBeNaN();
  });
});

describe('landed cost', () => {
  it('computes customs value, IGI, DTA and IVA on the right bases', () => {
    const r = computeLandedCost(baseInput);
    // producto 10*20*100 = 20,000; flete 1,000 → valor aduana 21,000
    expect(r.customsValueMXN).toBeCloseTo(21_000);
    const get = (k: string) => r.lines.find((l) => l.key === k)?.amountMXN ?? NaN;
    expect(get('tariff')).toBeCloseTo(2_100);
    expect(get('dta')).toBeCloseTo(21_000 * TAX_PROFILE_MX_DEFAULT.dtaRate);
    expect(get('iva')).toBeCloseTo((21_000 + 2_100 + 168) * 0.16);
    expect(r.totalMXN).toBeCloseTo(r.lines.reduce((a, l) => a + l.amountMXN, 0));
    expect(r.perUnitMXN).toBeCloseTo(r.totalMXN / 100);
    expect(r.unknownCritical).toEqual([]);
  });
  it('flags unknown critical components', () => {
    const r = computeLandedCost({ ...baseInput, tariffRate: { value: fixed(0.1), status: 'desconocido' } });
    expect(r.unknownCritical).toContain('Arancel (IGI)');
  });
  it('rejects zero units', () => {
    expect(() => computeLandedCost({ ...baseInput, units: 0 })).toThrow();
  });
  it('simulates margin reproducibly with percentiles ordered', () => {
    const input = { ...baseInput, fxMXNperUSD: { min: 18, mode: 20, max: 22 } };
    const a = simulateMargin(input, { min: 300, mode: 350, max: 400 }, 25, 500, 3);
    const b = simulateMargin(input, { min: 300, mode: 350, max: 400 }, 25, 500, 3);
    expect(a).toEqual(b);
    expect(a.marginPct.p5).toBeLessThanOrEqual(a.marginPct.p50);
    expect(a.marginPct.p50).toBeLessThanOrEqual(a.marginPct.p95);
    expect(a.probLossOrBelowFloor).toBeGreaterThanOrEqual(0);
  });
});

const alt = (over: Partial<Alternative>): Alternative => ({
  id: 'x', supplierId: 'S', route: 'r', units: 500, unitCostMXN: 100, leadTimeDays: 30, leadTimeStdDays: 5,
  failureRisk: 0.05, defectRate: 0.02, moq: 100, supplierVerified: true, ...over,
});
const constraints: Constraints = { budgetMXN: 100_000, deadlineDays: 60, maxFailureRisk: 0.1, maxDefectRate: 0.05, requireVerifiedSupplier: true };

describe('optimizer', () => {
  it('marks hard-constraint violations', () => {
    const e = evaluate(alt({ units: 50, failureRisk: 0.3, supplierVerified: false, leadTimeDays: 70 }), constraints);
    expect(e.feasible).toBe(false);
    expect(e.violations.length).toBeGreaterThanOrEqual(4);
  });
  it('computes the Pareto front', () => {
    const items = [alt({ id: 'a', unitCostMXN: 90 }), alt({ id: 'b', unitCostMXN: 95, leadTimeDays: 10 }), alt({ id: 'c', unitCostMXN: 99 })].map((a) =>
      evaluate(a, constraints),
    );
    expect(dominates(items[0], items[2])).toBe(true);
    expect(paretoFront(items).map((x) => x.id).sort()).toEqual(['a', 'b']);
  });
  it('does not just pick the cheapest when it is riskier', () => {
    const cheapRisky = alt({ id: 'cheap', unitCostMXN: 95, failureRisk: 0.09, defectRate: 0.049 });
    const safe = alt({ id: 'safe', unitCostMXN: 100, failureRisk: 0.01, defectRate: 0.005 });
    const r = optimize([cheapRisky, safe], constraints);
    expect(r.picks.menor_costo?.id).toBe('cheap');
    expect(r.recommended?.id).toBe('safe');
    expect(r.explanation).toContain('cheap');
  });
  it('returns no recommendation when nothing is feasible', () => {
    const r = optimize([alt({ supplierVerified: false })], constraints);
    expect(r.recommended).toBeNull();
  });
});

const policyBase: PolicyInput = {
  supplierVerified: true, unknownCriticalCosts: [], regulatoryUncertain: false,
  marginP50Pct: 45, marginP5Pct: 35, marginFloorPct: 25, riskScore: 0.05, riskLimit: 0.15,
  trendGrowth: 0.3, trendPersistenceWeeks: 8, priceTrend30dPct: 0, units: 500, moq: 300,
  volumeDiscountNextTierPct: 1, quoteExpiresInDays: 10, daysToCustomerDeadline: 60, leadTimeDays: 45,
  dataFreshnessDays: 3, alternativeSupplierAvailable: true,
};

describe('decision policy', () => {
  it('buys when every rule passes, always requiring human approval', () => {
    const d = decide(policyBase);
    expect(d.action).toBe('BUY_NOW');
    expect(d.requiresHumanApproval).toBe(true);
    expect(d.confidence).toBe('alta');
  });
  it.each([
    [{ unknownCriticalCosts: ['Arancel'] }, 'DO_NOT_BUY'],
    [{ regulatoryUncertain: true }, 'DO_NOT_BUY'],
    [{ marginP50Pct: 10 }, 'DO_NOT_BUY'],
    [{ riskScore: 0.5 }, 'DO_NOT_BUY'],
    [{ supplierVerified: false }, 'CHANGE_SUPPLIER'],
    [{ supplierVerified: false, alternativeSupplierAvailable: false }, 'DO_NOT_BUY'],
    [{ units: 100 }, 'CHANGE_QUANTITY'],
    [{ trendPersistenceWeeks: 1 }, 'WAIT'],
    [{ priceTrend30dPct: -8, leadTimeDays: 30 }, 'WAIT'],
    [{ volumeDiscountNextTierPct: 6 }, 'NEGOTIATE'],
    [{ marginP5Pct: 20 }, 'NEGOTIATE'],
  ] as const)('applies rule %o → %s', (over, expected) => {
    expect(decide({ ...policyBase, ...over }).action).toBe(expected);
  });
  it('lowers confidence and lists missing data for stale inputs', () => {
    const d = decide({ ...policyBase, dataFreshnessDays: 30 });
    expect(d.confidence).toBe('baja');
    expect(d.missingData.length).toBeGreaterThan(0);
  });
});

describe('opportunity score', () => {
  it('weights sum to 100 with full coverage', () => {
    const all = { intent: 1, trend: 1, margin: 1, creators: 1, localDemand: 1, supplier: 1, logistics: 1, differentiation: 1, evidence: 1 };
    const s = scoreOpportunity(all);
    expect(s.score).toBe(100);
    expect(s.coverage).toBeCloseTo(1);
    expect(s.calibratedProbability).toBeNull();
  });
  it('reduces coverage for missing components instead of inventing them', () => {
    const s = scoreOpportunity({ intent: 1, margin: null });
    expect(s.coverage).toBeCloseTo(0.2);
    expect(s.score).toBe(20);
  });
  it('applies penalties once and clamps at 0', () => {
    const s = scoreOpportunity({ intent: 0.1 }, ['vanityOnly', 'vanityOnly']);
    expect(s.penalties).toHaveLength(1);
    expect(s.score).toBe(0);
  });
});
