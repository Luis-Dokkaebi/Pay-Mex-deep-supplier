/**
 * Catálogo de la app cliente de Pay Mex (demo).
 *
 * Precios, tendencias y estados son datos de ejemplo para la demostración.
 * Los enlaces sociales apuntan a páginas públicas reales de hashtags en
 * TikTok, Instagram y Facebook: no se fabrican publicaciones ni creadores.
 */
import type { PricedItem } from '../lib/pricing';
import type { SourcingProduct } from '../lib/sourcing';

export type Illustration =
  | 'tee' | 'hoodie' | 'projector' | 'lights' | 'bottle' | 'earbuds' | 'ringlight' | 'organizer' | 'blocks' | 'mug';

export type Season = 'Navidad' | 'Reyes' | 'Todo el año';

export interface CatalogItem extends PricedItem, SourcingProduct {
  readonly name: string;
  readonly blurb: string;
  readonly retailMXN: number;
  readonly illustration: Illustration;
  /** Foto en /public/img; null usa la ilustración. */
  readonly image: string | null;
  readonly tone: readonly [string, string];
  readonly hashtags: readonly string[];
  readonly trend: { readonly growthPct: number; readonly weeks: number; readonly season: Season; readonly peak: string };
  readonly topStates: readonly string[];
  readonly christmas: boolean;
  readonly specs: readonly string[];
  /** Id del producto en los motores de la consola de operación, si existe. */
  readonly engineId: string | null;
}

export const CATALOG: readonly CatalogItem[] = [
  {
    id: 'playera-algodon', name: 'Playera 100% algodón 180 g', category: 'Playeras', illustration: 'tee', image: null,
    blurb: 'Base para sublimar y personalizar. La más pedida para regalos de grupo, posadas y uniformes de fin de año.',
    unitPriceMXN: 58, retailMXN: 149, moq: 100, baseFobUSD: 1.9, unitWeightKg: 0.2, tone: ['#f3efe6', '#d9cfbd'],
    hashtags: ['playeraspersonalizadas', 'sublimacion', 'playerasnavideñas'],
    trend: { growthPct: 38, weeks: 9, season: 'Navidad', peak: '10–22 dic' },
    topStates: ['CDMX', 'JAL', 'NL', 'MEX', 'PUE'], christmas: true, engineId: null,
    specs: ['Tallas CH a XXG', '12 colores', 'Cuello redondo reforzado', 'Apta para DTF y serigrafía'],
  },
  {
    id: 'sudadera-navidena', name: 'Sudadera navideña unisex', category: 'Sudaderas', illustration: 'hoodie', image: null,
    blurb: 'Tejido afelpado con diseños de temporada. Ticket alto y recompra para intercambios.',
    unitPriceMXN: 189, retailMXN: 449, moq: 100, baseFobUSD: 6.2, unitWeightKg: 0.55, tone: ['#f6e3df', '#d98f84'],
    hashtags: ['uglysweater', 'outfitnavideño', 'sudaderanavideña'],
    trend: { growthPct: 54, weeks: 6, season: 'Navidad', peak: '1–20 dic' },
    topStates: ['NL', 'CHH', 'COA', 'CDMX', 'JAL'], christmas: true, engineId: null,
    specs: ['Algodón/poliéster 280 g', 'Tallas CH a XG', '6 diseños', 'Empaque individual'],
  },
  {
    id: 'mini-proyector', name: 'Mini proyector portátil 1080p', category: 'Electrónica', illustration: 'projector', image: null,
    blurb: 'Cine en casa para posadas y vacaciones. Se viraliza con videos de "noche de películas".',
    unitPriceMXN: 612, retailMXN: 1390, moq: 50, baseFobUSD: 27, unitWeightKg: 0.9, tone: ['#e4ecf3', '#9fb6cc'],
    hashtags: ['miniproyector', 'proyectorportatil', 'nochedepeliculas'],
    trend: { growthPct: 32, weeks: 7, season: 'Navidad', peak: '15–24 dic' },
    topStates: ['CDMX', 'JAL', 'NL', 'QRO'], christmas: true, engineId: 'mini-proyector',
    specs: ['1080p nativo', 'Wi-Fi y Bluetooth', 'Hasta 120"', 'Garantía de proveedor 6 meses'],
  },
  {
    id: 'luces-led', name: 'Serie LED 10 m luz cálida', category: 'Navidad', illustration: 'lights', image: null,
    blurb: 'Rotación altísima en diciembre. Ideal como producto gancho para tiendas en línea.',
    unitPriceMXN: 46, retailMXN: 129, moq: 200, baseFobUSD: 1.4, unitWeightKg: 0.25, tone: ['#2b2a33', '#5a4a2a'],
    hashtags: ['lucesnavideñas', 'decoracionnavideña', 'navidad2026'],
    trend: { growthPct: 61, weeks: 5, season: 'Navidad', peak: '1–15 dic' },
    topStates: ['MEX', 'CDMX', 'PUE', 'VER', 'GTO'], christmas: true, engineId: null,
    specs: ['100 LED', '8 modos', 'Conector USB', 'Requiere NOM de seguridad eléctrica'],
  },
  {
    id: 'termo-acero', name: 'Termo de acero inoxidable 1 L', category: 'Hogar', illustration: 'bottle', image: null,
    blurb: 'Regalo corporativo por excelencia. Grabado láser con logo a partir de 100 piezas.',
    unitPriceMXN: 98, retailMXN: 349, moq: 100, baseFobUSD: 3.6, unitWeightKg: 0.45, tone: ['#e3ece6', '#93ae9b'],
    hashtags: ['termo', 'vasotermico', 'regaloscorporativos'],
    trend: { growthPct: 12, weeks: 11, season: 'Todo el año', peak: 'Constante' },
    topStates: ['NL', 'JAL', 'CDMX', 'SON'], christmas: false, engineId: 'termo-acero',
    specs: ['Acero 304', 'Doble pared al vacío', '12 h frío / 8 h calor', 'Grabado láser opcional'],
  },
  {
    id: 'audifonos', name: 'Audífonos inalámbricos con estuche', category: 'Audio', illustration: 'earbuds', image: null,
    blurb: 'Regalo de intercambio en el rango de $300 a $500. Margen sano y poco volumen de flete.',
    unitPriceMXN: 142, retailMXN: 399, moq: 100, baseFobUSD: 5.8, unitWeightKg: 0.12, tone: ['#ece9f4', '#a99fc9'],
    hashtags: ['audifonosbluetooth', 'regalosdenavidad', 'intercambionavideño'],
    trend: { growthPct: 27, weeks: 8, season: 'Navidad', peak: '8–24 dic' },
    topStates: ['CDMX', 'MEX', 'JAL', 'BC'], christmas: true, engineId: null,
    specs: ['Bluetooth 5.3', '24 h con estuche', 'Carga USB-C', 'Certificación IFT por confirmar'],
  },
  {
    id: 'lampara-aro', name: 'Lámpara de aro LED 26 cm', category: 'Electrónica', illustration: 'ringlight', image: null,
    blurb: 'Accesorio para creadores. Tendencia a la baja: el sistema recomienda vender inventario, no comprar.',
    unitPriceMXN: 136, retailMXN: 299, moq: 100, baseFobUSD: 5.2, unitWeightKg: 0.8, tone: ['#f1ece4', '#c8bba6'],
    hashtags: ['ringlight', 'lamparadearo', 'creadoresdecontenido'],
    trend: { growthPct: -8, weeks: 2, season: 'Todo el año', peak: 'En descenso' },
    topStates: ['CDMX', 'JAL'], christmas: false, engineId: 'lampara-aro',
    specs: ['3 tonos de luz', 'Tripié 1.6 m', 'Soporte para celular', 'USB'],
  },
  {
    id: 'organizador-acrilico', name: 'Organizador acrílico de cosméticos', category: 'Belleza', illustration: 'organizer', image: null,
    blurb: 'Viral en videos de "organiza conmigo". Arancel y regulación aún por confirmar.',
    unitPriceMXN: 88, retailMXN: 279, moq: 100, baseFobUSD: 2.9, unitWeightKg: 0.6, tone: ['#f7e8ee', '#d7a7ba'],
    hashtags: ['organizaconmigo', 'organizadordemaquillaje', 'acrilico'],
    trend: { growthPct: 21, weeks: 4, season: 'Todo el año', peak: 'Constante' },
    topStates: ['JAL', 'CDMX', 'YUC'], christmas: false, engineId: 'organizador-acrilico',
    specs: ['Acrílico transparente', '3 o 5 niveles', 'Armado sin herramientas'],
  },
  {
    id: 'bloques', name: 'Set de bloques de construcción 500 pzs', category: 'Juguetes', illustration: 'blocks', image: null,
    blurb: 'Pico fuerte para Día de Reyes. Requiere NOM de juguetes y etiquetado en español.',
    unitPriceMXN: 165, retailMXN: 449, moq: 100, baseFobUSD: 6.5, unitWeightKg: 0.7, tone: ['#fdf0d8', '#f0b94f'],
    hashtags: ['diadereyes', 'juguetes', 'regalosparaniños'],
    trend: { growthPct: 44, weeks: 4, season: 'Reyes', peak: '26 dic – 5 ene' },
    topStates: ['MEX', 'CDMX', 'PUE', 'GTO', 'JAL'], christmas: true, engineId: null,
    specs: ['500 piezas compatibles', 'Edad 6+', 'Caja con manual en español', 'NOM-015 por validar'],
  },
  {
    id: 'taza-navidena', name: 'Taza cerámica navideña 350 ml', category: 'Hogar', illustration: 'mug', image: null,
    blurb: 'Complemento de canasta navideña. Se vende en kits con chocolate o café.',
    unitPriceMXN: 39, retailMXN: 119, moq: 144, baseFobUSD: 1.1, unitWeightKg: 0.4, tone: ['#f4e1d7', '#c4705a'],
    hashtags: ['tazasnavideñas', 'canastanavideña', 'regalosnavideños'],
    trend: { growthPct: 33, weeks: 5, season: 'Navidad', peak: '5–20 dic' },
    topStates: ['PUE', 'CDMX', 'MEX', 'VER'], christmas: true, engineId: null,
    specs: ['Cerámica esmaltada', 'Apta microondas', '4 diseños', 'Caja individual'],
  },
];

export function itemById(id: string): CatalogItem | undefined {
  return CATALOG.find((i) => i.id === id);
}

/** Similares: misma categoría o temporada, ordenados por crecimiento de tendencia. */
export function similarTo(item: CatalogItem, limit = 4): CatalogItem[] {
  return CATALOG.filter((c) => c.id !== item.id && (c.category === item.category || c.trend.season === item.trend.season))
    .sort((a, b) => b.trend.growthPct - a.trend.growthPct)
    .slice(0, limit);
}

export type Network = 'TikTok' | 'Instagram' | 'Facebook';

/** Enlaces a páginas públicas de hashtag. Son búsquedas reales, no publicaciones fabricadas. */
export function hashtagLinks(tag: string): { readonly network: Network; readonly url: string }[] {
  const t = encodeURIComponent(tag);
  return [
    { network: 'TikTok', url: `https://www.tiktok.com/tag/${t}` },
    { network: 'Instagram', url: `https://www.instagram.com/explore/tags/${t}/` },
    { network: 'Facebook', url: `https://www.facebook.com/hashtag/${t}` },
  ];
}

export function marginPct(item: CatalogItem): number {
  return ((item.retailMXN - item.unitPriceMXN) / item.retailMXN) * 100;
}
