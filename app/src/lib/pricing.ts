/**
 * Precios de pedido mayorista: líneas de carrito, descuentos por volumen e IVA.
 *
 * Regla comercial vigente en la demo: 10% de descuento en playeras a partir de
 * 1,000 piezas en la misma línea de pedido. Las reglas viven en una tabla para
 * poder versionarlas sin tocar el cálculo.
 */

export interface PricedItem {
  readonly id: string;
  readonly category: string;
  readonly unitPriceMXN: number;
  readonly moq: number;
}

export interface CartLine {
  readonly productId: string;
  readonly qty: number;
}

export interface VolumeRule {
  readonly id: string;
  readonly category: string;
  readonly minQty: number;
  readonly discountPct: number;
  readonly label: string;
}

export const VOLUME_RULES: readonly VolumeRule[] = [
  { id: 'playeras-1000', category: 'Playeras', minQty: 1000, discountPct: 10, label: '−10% en playeras desde 1,000 piezas' },
];

export const IVA_RATE = 0.16;

export interface NextTier {
  readonly rule: VolumeRule;
  readonly missingQty: number;
}

export interface PricedLine {
  readonly productId: string;
  readonly qty: number;
  readonly unitPriceMXN: number;
  readonly subtotalMXN: number;
  readonly discountPct: number;
  readonly discountMXN: number;
  readonly totalMXN: number;
  readonly appliedRule: VolumeRule | null;
  readonly nextTier: NextTier | null;
}

export interface PricedCart {
  readonly lines: readonly PricedLine[];
  readonly units: number;
  readonly subtotalMXN: number;
  readonly discountMXN: number;
  readonly taxableMXN: number;
  readonly ivaMXN: number;
  readonly totalMXN: number;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Cantidad válida: entero, al menos el mínimo de compra del producto. */
export function normalizeQty(qty: number, moq: number): number {
  if (!Number.isFinite(qty)) return moq;
  return Math.max(moq, Math.floor(qty));
}

export function applicableRule(category: string, qty: number, rules: readonly VolumeRule[] = VOLUME_RULES): VolumeRule | null {
  const hits = rules.filter((r) => r.category === category && qty >= r.minQty);
  return hits.reduce<VolumeRule | null>((best, r) => (!best || r.discountPct > best.discountPct ? r : best), null);
}

export function nextTierFor(category: string, qty: number, rules: readonly VolumeRule[] = VOLUME_RULES): NextTier | null {
  const upcoming = rules.filter((r) => r.category === category && qty < r.minQty).sort((a, b) => a.minQty - b.minQty)[0];
  return upcoming ? { rule: upcoming, missingQty: upcoming.minQty - qty } : null;
}

export function priceLine(item: PricedItem, rawQty: number, rules: readonly VolumeRule[] = VOLUME_RULES): PricedLine {
  const qty = normalizeQty(rawQty, item.moq);
  const subtotal = round2(item.unitPriceMXN * qty);
  const rule = applicableRule(item.category, qty, rules);
  const discountPct = rule?.discountPct ?? 0;
  const discount = round2((subtotal * discountPct) / 100);
  return {
    productId: item.id,
    qty,
    unitPriceMXN: item.unitPriceMXN,
    subtotalMXN: subtotal,
    discountPct,
    discountMXN: discount,
    totalMXN: round2(subtotal - discount),
    appliedRule: rule,
    nextTier: nextTierFor(item.category, qty, rules),
  };
}

export function priceCart(
  lines: readonly CartLine[],
  lookup: (id: string) => PricedItem | undefined,
  rules: readonly VolumeRule[] = VOLUME_RULES,
): PricedCart {
  const priced = lines.flatMap((l) => {
    const item = lookup(l.productId);
    return item ? [priceLine(item, l.qty, rules)] : [];
  });
  const subtotal = round2(priced.reduce((a, l) => a + l.subtotalMXN, 0));
  const discount = round2(priced.reduce((a, l) => a + l.discountMXN, 0));
  const taxable = round2(subtotal - discount);
  const iva = round2(taxable * IVA_RATE);
  return {
    lines: priced,
    units: priced.reduce((a, l) => a + l.qty, 0),
    subtotalMXN: subtotal,
    discountMXN: discount,
    taxableMXN: taxable,
    ivaMXN: iva,
    totalMXN: round2(taxable + iva),
  };
}

/** Agrega o actualiza una línea sin mutar el carrito original. */
export function upsertLine(cart: readonly CartLine[], productId: string, qty: number): CartLine[] {
  const exists = cart.some((l) => l.productId === productId);
  return exists ? cart.map((l) => (l.productId === productId ? { productId, qty } : l)) : [...cart, { productId, qty }];
}

export function removeLine(cart: readonly CartLine[], productId: string): CartLine[] {
  return cart.filter((l) => l.productId !== productId);
}
