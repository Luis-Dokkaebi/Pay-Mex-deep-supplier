/**
 * Catálogo de las 32 entidades federativas con:
 * - posición en un cartograma esquemático (no es un mapa a escala);
 * - centroide aproximado para ubicar al usuario a nivel ESTADO.
 *
 * Privacidad: las coordenadas del dispositivo solo se usan en memoria para estimar
 * el estado más cercano y se descartan. Nunca se almacenan.
 */

export interface MxState {
  readonly code: string;
  readonly name: string;
  readonly col: number;
  readonly row: number;
  readonly lat: number;
  readonly lon: number;
}

export const MX_STATES: readonly MxState[] = [
  { code: 'BC', name: 'Baja California', col: 0, row: 0, lat: 30.6, lon: -115.1 },
  { code: 'SON', name: 'Sonora', col: 1, row: 0, lat: 29.3, lon: -110.3 },
  { code: 'CHH', name: 'Chihuahua', col: 2, row: 0, lat: 28.6, lon: -106.1 },
  { code: 'COA', name: 'Coahuila', col: 3, row: 0, lat: 27.3, lon: -102.0 },
  { code: 'NL', name: 'Nuevo León', col: 4, row: 0, lat: 25.6, lon: -99.9 },
  { code: 'BCS', name: 'Baja California Sur', col: 0, row: 1, lat: 25.4, lon: -111.6 },
  { code: 'SIN', name: 'Sinaloa', col: 1, row: 1, lat: 25.0, lon: -107.5 },
  { code: 'DUR', name: 'Durango', col: 2, row: 1, lat: 24.6, lon: -104.7 },
  { code: 'ZAC', name: 'Zacatecas', col: 3, row: 1, lat: 22.8, lon: -102.6 },
  { code: 'SLP', name: 'San Luis Potosí', col: 4, row: 1, lat: 22.6, lon: -100.4 },
  { code: 'TAM', name: 'Tamaulipas', col: 5, row: 1, lat: 24.3, lon: -98.6 },
  { code: 'NAY', name: 'Nayarit', col: 1, row: 2, lat: 21.75, lon: -104.85 },
  { code: 'AGS', name: 'Aguascalientes', col: 2, row: 2, lat: 21.88, lon: -102.29 },
  { code: 'GTO', name: 'Guanajuato', col: 3, row: 2, lat: 20.9, lon: -101.0 },
  { code: 'QRO', name: 'Querétaro', col: 4, row: 2, lat: 20.85, lon: -99.85 },
  { code: 'HGO', name: 'Hidalgo', col: 5, row: 2, lat: 20.5, lon: -98.9 },
  { code: 'VER', name: 'Veracruz', col: 6, row: 2, lat: 19.5, lon: -96.6 },
  { code: 'JAL', name: 'Jalisco', col: 1, row: 3, lat: 20.6, lon: -103.6 },
  { code: 'MICH', name: 'Michoacán', col: 2, row: 3, lat: 19.2, lon: -101.9 },
  { code: 'MEX', name: 'Estado de México', col: 3, row: 3, lat: 19.35, lon: -99.6 },
  { code: 'CDMX', name: 'Ciudad de México', col: 4, row: 3, lat: 19.43, lon: -99.13 },
  { code: 'TLAX', name: 'Tlaxcala', col: 5, row: 3, lat: 19.4, lon: -98.2 },
  { code: 'PUE', name: 'Puebla', col: 6, row: 3, lat: 19.0, lon: -97.9 },
  { code: 'YUC', name: 'Yucatán', col: 8, row: 3, lat: 20.7, lon: -89.1 },
  { code: 'COL', name: 'Colima', col: 1, row: 4, lat: 19.1, lon: -103.9 },
  { code: 'GRO', name: 'Guerrero', col: 2, row: 4, lat: 17.6, lon: -99.9 },
  { code: 'MOR', name: 'Morelos', col: 3, row: 4, lat: 18.75, lon: -99.1 },
  { code: 'OAX', name: 'Oaxaca', col: 4, row: 4, lat: 17.05, lon: -96.7 },
  { code: 'TAB', name: 'Tabasco', col: 6, row: 4, lat: 17.95, lon: -92.6 },
  { code: 'CAM', name: 'Campeche', col: 7, row: 4, lat: 18.9, lon: -90.4 },
  { code: 'QROO', name: 'Quintana Roo', col: 8, row: 4, lat: 19.6, lon: -88.0 },
  { code: 'CHIS', name: 'Chiapas', col: 5, row: 5, lat: 16.5, lon: -92.5 },
];

export function stateByCode(code: string): MxState | undefined {
  return MX_STATES.find((s) => s.code === code);
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

/** Máxima distancia aceptada a un centroide: fuera de ella se considera fuera de México. */
export const MAX_DISTANCE_KM = 450;

/**
 * Estima el estado más cercano por centroide. Es APROXIMADO (fronteras irregulares):
 * la interfaz siempre pide confirmar el estado sugerido.
 */
export function approximateState(lat: number, lon: number): { state: MxState; distanceKm: number } | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const ranked = MX_STATES.map((s) => ({ state: s, distanceKm: haversineKm(lat, lon, s.lat, s.lon) })).sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );
  const best = ranked[0];
  return best.distanceKm <= MAX_DISTANCE_KM ? best : null;
}
