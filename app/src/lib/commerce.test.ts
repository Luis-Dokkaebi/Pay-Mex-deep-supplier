import { describe, expect, test } from 'vitest';
import { applicableRule, nextTierFor, normalizeQty, priceCart, priceLine, removeLine, upsertLine, type PricedItem } from './pricing';
import { DRIVERS, addDays, forecastCost, isActive } from './forecast';
import { COUNTRIES, quotesFor, rankQuotes, tariffFor, type SourcingProduct } from './sourcing';

const TEE: PricedItem = { id: 'playera', category: 'Playeras', unitPriceMXN: 58, moq: 100 };
const LAMP: PricedItem = { id: 'lampara', category: 'Navidad', unitPriceMXN: 120, moq: 50 };
const lookup = (id: string) => [TEE, LAMP].find((i) => i.id === id);

describe('pricing', () => {
  test('applies 10% to t-shirts from exactly 1,000 pieces', () => {
    const line = priceLine(TEE, 1000);
    expect(line.discountPct).toBe(10);
    expect(line.subtotalMXN).toBe(58000);
    expect(line.discountMXN).toBe(5800);
    expect(line.totalMXN).toBe(52200);
    expect(line.nextTier).toBeNull();
  });

  test('no discount at 999 t-shirts and reports missing quantity', () => {
    const line = priceLine(TEE, 999);
    expect(line.discountPct).toBe(0);
    expect(line.nextTier?.missingQty).toBe(1);
  });

  test('other categories never get the t-shirt discount', () => {
    expect(priceLine(LAMP, 5000).discountPct).toBe(0);
    expect(applicableRule('Navidad', 5000)).toBeNull();
    expect(nextTierFor('Navidad', 10)).toBeNull();
  });

  test('quantity is floored to an integer and raised to the MOQ', () => {
    expect(normalizeQty(12.7, 100)).toBe(100);
    expect(normalizeQty(250.9, 100)).toBe(250);
    expect(normalizeQty(Number.NaN, 100)).toBe(100);
    expect(priceLine(TEE, 3).qty).toBe(100);
  });

  test('cart totals add IVA over the discounted base', () => {
    const cart = priceCart([{ productId: 'playera', qty: 1000 }, { productId: 'lampara', qty: 50 }, { productId: 'missing', qty: 9 }], lookup);
    expect(cart.lines).toHaveLength(2);
    expect(cart.units).toBe(1050);
    expect(cart.subtotalMXN).toBe(64000);
    expect(cart.discountMXN).toBe(5800);
    expect(cart.ivaMXN).toBe(9312);
    expect(cart.totalMXN).toBe(67512);
  });

  test('cart helpers do not mutate the original cart', () => {
    const cart = [{ productId: 'playera', qty: 100 }] as const;
    const added = upsertLine(cart, 'lampara', 50);
    const updated = upsertLine(added, 'playera', 1200);
    expect(cart).toEqual([{ productId: 'playera', qty: 100 }]);
    expect(updated).toEqual([{ productId: 'playera', qty: 1200 }, { productId: 'lampara', qty: 50 }]);
    expect(removeLine(updated, 'playera')).toEqual([{ productId: 'lampara', qty: 50 }]);
  });
});

describe('forecast', () => {
  const base = { baseUnitMXN: 100, startIso: '2026-12-08', weeks: 16, fxWeeklyVol: 0.01 };

  test('is reproducible with the same seed', () => {
    expect(forecastCost(base)).toEqual(forecastCost(base));
  });

  test('percentiles are ordered every week', () => {
    for (const p of forecastCost(base).points) {
      expect(p.p10).toBeLessThanOrEqual(p.p50);
      expect(p.p50).toBeLessThanOrEqual(p.p90);
    }
  });

  test('Chinese New Year window raises the median versus the first week', () => {
    const f = forecastCost({ ...base, fxWeeklyVol: 0 });
    const cnyWeek = f.points.find((p) => p.activeDrivers.includes('cny-2027'));
    expect(cnyWeek).toBeDefined();
    expect(cnyWeek!.p50).toBeGreaterThan(f.points[0].p50);
    expect(f.bestWeek.p50).toBeLessThanOrEqual(f.worstWeek.p50);
    expect(f.savingVsWorstPct).toBeGreaterThan(0);
  });

  test('rejects invalid input', () => {
    expect(() => forecastCost({ ...base, baseUnitMXN: 0 })).toThrow();
    expect(() => forecastCost({ ...base, weeks: 0 })).toThrow();
  });

  test('date helpers', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    const cny = DRIVERS.find((d) => d.id === 'cny-2027')!;
    expect(isActive(cny, '2027-02-06')).toBe(true);
    expect(isActive(cny, '2026-12-08')).toBe(false);
  });
});

describe('sourcing', () => {
  const tee: SourcingProduct = { id: 'playera', category: 'Playeras', baseFobUSD: 1.9, unitWeightKg: 0.2 };
  const projector: SourcingProduct = { id: 'proy', category: 'Electrónica', baseFobUSD: 27, unitWeightKg: 0.9 };

  test('only countries that compete in the category quote', () => {
    const codes = quotesFor(projector).map((q) => q.country.code);
    expect(codes).toEqual(['CN', 'VN', 'IN']);
    expect(quotesFor(tee).length).toBeGreaterThanOrEqual(7);
  });

  test('quotes are deterministic', () => {
    expect(quotesFor(tee)).toEqual(quotesFor(tee));
  });

  test('agreement countries get preferential tariff, others the 2026 rate', () => {
    const vn = COUNTRIES.find((c) => c.code === 'VN')!;
    const cn = COUNTRIES.find((c) => c.code === 'CN')!;
    expect(tariffFor('Playeras', vn).rate.mode).toBeLessThan(tariffFor('Playeras', cn).rate.mode);
    expect(tariffFor('Desconocida', cn).status).toBe('desconocido');
  });

  test('ranking is sorted by risk-adjusted cost and flags risky options', () => {
    const ranked = rankQuotes(tee, 1000);
    for (let i = 1; i < ranked.length; i += 1) expect(ranked[i].riskAdjustedMXN).toBeGreaterThanOrEqual(ranked[i - 1].riskAdjustedMXN);
    expect(ranked.every((r) => r.perUnitMXN > 0 && r.leadDays > 0)).toBe(true);
    const small = rankQuotes(tee, 200);
    expect(small.some((r) => r.flags.some((f) => f.startsWith('MOQ')))).toBe(true);
  });
});
