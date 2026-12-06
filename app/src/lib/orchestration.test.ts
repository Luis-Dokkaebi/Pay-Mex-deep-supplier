import { runDag, validateDag, type TaskSpec, type TaskEvent } from './dag';
import { DEFAULT_THRESHOLDS, advance, promotionGate, reject, rollback, type Registry } from './governance';
import { approximateState, MX_STATES, stateByCode } from './geo';
import { aggregateByState, classifyComment, confidenceFromSample, intensity, normalizeSignal, type Signal } from './signals';
import { buildSwarm, DEFAULT_SWARM_CONFIG, type Dossier } from './swarm';
import { PRODUCTS, DEMO_SIGNALS, DEMO_STATE_COVERAGE, alternativesFor } from '../data/demo';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const task = (id: string, deps: string[] = [], over: Partial<TaskSpec> = {}): TaskSpec => ({
  id, agent: id, label: id, kind: 'work', deps, cost: 1, timeoutMs: 200, maxRetries: 0,
  run: async () => {
    await delay(20);
    return { value: id };
  },
  ...over,
});

describe('dag executor', () => {
  it('rejects cycles, duplicates and unknown deps', () => {
    expect(() => validateDag([task('a', ['b']), task('b', ['a'])])).toThrow(/Ciclo/);
    expect(() => validateDag([task('a'), task('a')])).toThrow(/duplicados/);
    expect(() => validateDag([task('a', ['z'])])).toThrow(/desconocida/);
  });
  it('runs independent tasks in parallel and respects dependencies', async () => {
    const events: TaskEvent[] = [];
    const r = await runDag([task('a'), task('b'), task('c'), task('d', ['a', 'b', 'c'])], {
      concurrency: 3, budget: 10, onEvent: (e) => events.push(e),
    });
    expect(r.maxConcurrent).toBe(3);
    expect(r.order.at(-1)).toBe('d');
    expect(r.parallelism).toBeGreaterThan(1.5);
    expect(Object.values(r.results).every((x) => x.status === 'completed')).toBe(true);
    expect(events.some((e) => e.status === 'running')).toBe(true);
  });
  it('honours the concurrency limit', async () => {
    const r = await runDag([task('a'), task('b'), task('c')], { concurrency: 1, budget: 10 });
    expect(r.maxConcurrent).toBe(1);
  });
  it('propagates verifier blocks to dependents', async () => {
    const v = task('v', ['a'], { kind: 'verify', run: async () => ({ value: null, blocked: 'contradicción' }) });
    const r = await runDag([task('a'), v, task('after', ['v'])], { concurrency: 2, budget: 10 });
    expect(r.results.v.status).toBe('blocked');
    expect(r.results.after.status).toBe('blocked');
    expect(r.results.after.reason).toContain('v');
  });
  it('retries then fails on errors and timeouts', async () => {
    let calls = 0;
    const flaky = task('f', [], { maxRetries: 1, run: async () => { calls += 1; if (calls === 1) throw new Error('boom'); return { value: 1 }; } });
    const slow = task('s', [], { timeoutMs: 10, run: async () => { await delay(50); return { value: 1 }; } });
    const r = await runDag([flaky, slow], { concurrency: 2, budget: 10 });
    expect(r.results.f.status).toBe('completed');
    expect(r.retries).toBe(1);
    expect(r.results.s.status).toBe('failed');
    expect(r.results.s.reason).toMatch(/timeout/);
  });
  it('blocks tasks when the budget is exhausted', async () => {
    const r = await runDag([task('a', [], { cost: 5 }), task('b', ['a'], { cost: 6 })], { concurrency: 1, budget: 10 });
    expect(r.results.b.status).toBe('blocked');
    expect(r.spent).toBe(5);
  });
  it('reuses cached results idempotently', async () => {
    const cache = new Map<string, unknown>([['a', 'cached']]);
    const r = await runDag([task('a'), task('b', ['a'])], { concurrency: 1, budget: 10, cache });
    expect(r.results.a.fromCache).toBe(true);
    expect(r.results.a.value).toBe('cached');
  });
});

const metrics = (costErrorPct: number, realizedMarginPct: number, onTimeRate: number, sampleSize = 50) => ({
  costErrorPct, realizedMarginPct, onTimeRate, sampleSize,
});
const registry: Registry = {
  championId: 'v1',
  versions: [
    { id: 'v1', description: 'base', stage: 'champion', metrics: metrics(8, 30, 0.8), history: [] },
    { id: 'v2', description: 'challenger', stage: 'candidate', metrics: metrics(6, 31, 0.85), history: [] },
    { id: 'v3', description: 'worse', stage: 'canary', metrics: metrics(9, 25, 0.7), history: [] },
  ],
};

describe('governance', () => {
  it('walks candidate → champion only through every stage and the gate', () => {
    let reg = registry;
    for (let i = 0; i < 4; i += 1) reg = advance(reg, 'v2', `2026-12-0${i + 1}`).registry;
    expect(reg.championId).toBe('v2');
    expect(reg.versions.find((v) => v.id === 'v1')?.stage).toBe('retired');
  });
  it('refuses promotion when the challenger is worse', () => {
    const { registry: reg, gate } = advance(registry, 'v3', '2026-12-01');
    expect(gate.pass).toBe(false);
    expect(reg.championId).toBe('v1');
  });
  it('requires minimum sample size and measured metrics', () => {
    expect(promotionGate(metrics(1, 50, 1, 5), null, DEFAULT_THRESHOLDS).pass).toBe(false);
    expect(promotionGate(null, null, DEFAULT_THRESHOLDS).pass).toBe(false);
  });
  it('rolls back to the previous champion', () => {
    let reg = registry;
    for (let i = 0; i < 4; i += 1) reg = advance(reg, 'v2', `2026-12-0${i + 1}`).registry;
    const back = rollback(reg, '2026-12-09');
    expect(back.championId).toBe('v1');
    expect(back.versions.find((v) => v.id === 'v2')?.stage).toBe('rejected');
    expect(() => rollback(registry, 'x')).toThrow();
  });
  it('rejects candidates and ignores terminal stages', () => {
    const reg = reject(registry, 'v2', '2026-12-01', 'backtest falló');
    expect(reg.versions.find((v) => v.id === 'v2')?.stage).toBe('rejected');
    expect(advance(reg, 'v2', 'x').gate.pass).toBe(false);
  });
});

describe('geo', () => {
  it('covers exactly 32 states with unique codes', () => {
    expect(MX_STATES).toHaveLength(32);
    expect(new Set(MX_STATES.map((s) => s.code)).size).toBe(32);
    expect(stateByCode('JAL')?.name).toBe('Jalisco');
  });
  it('approximates the state from coordinates and rejects points outside Mexico', () => {
    expect(approximateState(20.67, -103.35)?.state.code).toBe('JAL');
    expect(approximateState(21.16, -86.85)?.state.code).toBe('QROO');
    expect(approximateState(40.7, -74.0)).toBeNull();
    expect(approximateState(Number.NaN, 0)).toBeNull();
  });
});

describe('signals', () => {
  it.each([
    ['¿Dónde lo compro?', 'intencion'],
    ['¿Cuánto cuesta?', 'intencion'],
    ['¿Hacen envíos a Mérida?', 'intencion'],
    ['pásame el link', 'intencion'],
    ['Ya lo pedí', 'compra_reportada'],
    ['Ya me llegó', 'compra_reportada'],
    ['qué bonito', null],
  ])('classifies "%s" as %s', (text, expected) => {
    expect(classifyComment(text)).toBe(expected);
  });
  it('downgrades confirmed purchases without a legitimate source', () => {
    const s: Signal = { id: '1', productId: 'p', stateCode: 'CDMX', level: 'compra_confirmada', publishedAt: '2026-11-01', capturedAt: '2026-12-01', source: 'x' };
    expect(normalizeSignal(s).level).toBe('compra_reportada');
  });
  it('never invents signals for uncovered states', () => {
    const agg = aggregateByState(DEMO_SIGNALS, 'ZAC');
    expect(agg.sampleSize).toBe(0);
    expect(agg.salesLabel).toBe('Sin datos');
    expect(agg.confidence).toBe('sin_datos');
    expect(intensity(agg, 100)).toBeNull();
  });
  it('aggregates covered states and labels sales correctly', () => {
    const agg = aggregateByState(DEMO_SIGNALS, 'CDMX');
    expect(agg.sampleSize).toBeGreaterThan(0);
    expect(Object.keys(DEMO_STATE_COVERAGE)).toContain('CDMX');
    expect(['Ventas confirmadas', 'Ventas no verificadas']).toContain(agg.salesLabel);
    expect(confidenceFromSample(10)).toBe('baja');
    expect(confidenceFromSample(100)).toBe('media');
    expect(confidenceFromSample(500)).toBe('alta');
  });
});

describe('swarm', () => {
  const cfg = { ...DEFAULT_SWARM_CONFIG, maxLatencyMs: 0 };
  const run = async (productId: string) => {
    const p = PRODUCTS.find((x) => x.id === productId);
    if (!p) throw new Error('missing');
    const r = await runDag(buildSwarm(p, cfg), { concurrency: 4, budget: 100 });
    return { r, dossier: r.results.dossier.value as Dossier };
  };
  it('spawns one identity subagent per candidate supplier', () => {
    const p = PRODUCTS[0];
    const ids = buildSwarm(p, cfg).map((t) => t.id).filter((id) => id.startsWith('identity:'));
    expect(ids.length).toBe(alternativesFor(p).length / 2);
  });
  it('produces an explained dossier with a non-blind recommendation', async () => {
    const { r, dossier } = await run('mini-proyector');
    expect(r.results.dossier.status).toBe('completed');
    expect(dossier.decision.requiresHumanApproval).toBe(true);
    expect(dossier.optimization.recommended?.supplierVerified).toBe(true);
    expect(dossier.sources.length).toBeGreaterThan(0);
  });
  it('refuses to buy when tariff and regulation are unknown', async () => {
    const { dossier } = await run('organizador-acrilico');
    expect(dossier.decision.action).toBe('DO_NOT_BUY');
  });
  it('waits on a weak, short-lived trend', async () => {
    const { dossier } = await run('lampara-aro');
    expect(dossier.decision.action).toBe('WAIT');
  });
});
