/** Fecha de operación del sistema en la demo. */
export const TODAY = '2026-12-08';
export const CHRISTMAS = '2026-12-25';
export const REYES = '2027-01-06';

export function daysUntil(targetIso: string, fromIso: string = TODAY): number {
  return Math.round((Date.parse(targetIso) - Date.parse(fromIso)) / 86_400_000);
}

export function longToday(): string {
  return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${TODAY}T12:00:00Z`));
}
