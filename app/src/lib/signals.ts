/**
 * Taxonomía de señales comerciales. Regla: NO confundir atención con ventas.
 *
 *   promocion          → un creador muestra o menciona el producto.
 *   intencion          → comentario público que pregunta precio, dónde comprar, envíos, link.
 *   compra_reportada   → alguien declara haber comprado ("ya lo pedí"). No verificada.
 *   compra_confirmada  → solo desde fuente legítima: ventas propias, afiliación
 *                        autorizada, marketplace con acceso permitido o datos licenciados.
 *
 * Vistas y likes son métricas de atención, nunca evidencia de compra.
 */

export type SignalLevel = 'promocion' | 'intencion' | 'compra_reportada' | 'compra_confirmada';

export const LEVEL_LABEL: Record<SignalLevel, string> = {
  promocion: 'Promoción observada',
  intencion: 'Intención inferida',
  compra_reportada: 'Compra reportada (no verificada)',
  compra_confirmada: 'Compra confirmada',
};

const INTENT_PATTERNS: readonly RegExp[] = [
  /d[oó]nde\s+(lo\s+|la\s+)?(compro|consigo|venden)/i,
  /\bprecio\b|\bcu[aá]nto\s+(cuesta|sale)/i,
  /env[ií]os?\s+a\b|\bhacen\s+env[ií]os/i,
  /\blink\b|\benlace\b/i,
  /\bme\s+interesa\b|\blo\s+quiero\b/i,
];

/** Fin de palabra compatible con acentos (`\b` de JS no trata "í" como letra). */
const END = '(?=$|[^\\p{L}])';

const REPORTED_PURCHASE_PATTERNS: readonly RegExp[] = [
  new RegExp(`\\bya\\s+lo\\s+(ped[ií]|compr[eé])${END}`, 'iu'),
  new RegExp(`\\bya\\s+me\\s+lleg[oó]${END}`, 'iu'),
  new RegExp(`\\blo\\s+acabo\\s+de\\s+comprar${END}`, 'iu'),
];

/**
 * Clasifica un comentario público. Devuelve null si no hay señal comercial.
 * Un comentario nunca produce `compra_confirmada`: eso exige fuente transaccional.
 */
export function classifyComment(text: string): Extract<SignalLevel, 'intencion' | 'compra_reportada'> | null {
  if (REPORTED_PURCHASE_PATTERNS.some((r) => r.test(text))) return 'compra_reportada';
  if (INTENT_PATTERNS.some((r) => r.test(text))) return 'intencion';
  return null;
}

export type ConfirmedSource = 'ventas_propias' | 'afiliacion_autorizada' | 'marketplace_autorizado' | 'datos_licenciados' | 'encuesta';

export interface Signal {
  readonly id: string;
  readonly productId: string;
  readonly stateCode: string;
  readonly level: SignalLevel;
  readonly creatorHandle?: string;
  readonly postRef?: string;
  readonly publishedAt: string;
  readonly capturedAt: string;
  readonly source: string;
  readonly confirmedSource?: ConfirmedSource;
}

/** Una señal confirmada sin fuente legítima se degrada a reportada. */
export function normalizeSignal(s: Signal): Signal {
  if (s.level === 'compra_confirmada' && !s.confirmedSource) return { ...s, level: 'compra_reportada' };
  return s;
}

export type Confidence = 'sin_datos' | 'baja' | 'media' | 'alta';

export const SAMPLE_LOW = 30;
export const SAMPLE_HIGH = 200;

export function confidenceFromSample(n: number): Confidence {
  if (n === 0) return 'sin_datos';
  if (n < SAMPLE_LOW) return 'baja';
  if (n < SAMPLE_HIGH) return 'media';
  return 'alta';
}

export interface StateAggregate {
  readonly stateCode: string;
  readonly counts: Record<SignalLevel, number>;
  readonly sampleSize: number;
  readonly creators: number;
  readonly products: readonly string[];
  readonly lastCapturedAt: string | null;
  readonly confidence: Confidence;
  readonly salesLabel: 'Ventas confirmadas' | 'Ventas no verificadas' | 'Sin datos';
}

function emptyCounts(): Record<SignalLevel, number> {
  return { promocion: 0, intencion: 0, compra_reportada: 0, compra_confirmada: 0 };
}

export function aggregateByState(signals: readonly Signal[], stateCode: string, sinceIso?: string): StateAggregate {
  const rows = signals
    .map(normalizeSignal)
    .filter((s) => s.stateCode === stateCode && (!sinceIso || s.publishedAt >= sinceIso));
  const counts = rows.reduce((acc, s) => ({ ...acc, [s.level]: acc[s.level] + 1 }), emptyCounts());
  const creators = new Set(rows.map((s) => s.creatorHandle).filter(Boolean)).size;
  const products = [...new Set(rows.map((s) => s.productId))];
  const lastCapturedAt = rows.reduce<string | null>((m, s) => (m === null || s.capturedAt > m ? s.capturedAt : m), null);
  const salesLabel =
    rows.length === 0 ? 'Sin datos' : counts.compra_confirmada > 0 ? 'Ventas confirmadas' : 'Ventas no verificadas';
  return {
    stateCode,
    counts,
    sampleSize: rows.length,
    creators,
    products,
    lastCapturedAt,
    confidence: confidenceFromSample(rows.length),
    salesLabel,
  };
}

/** Intensidad relativa 0–1 para colorear el mapa. Estados sin datos devuelven null (no 0). */
export function intensity(agg: StateAggregate, maxSample: number): number | null {
  if (agg.sampleSize === 0 || maxSample === 0) return null;
  return agg.sampleSize / maxSample;
}
