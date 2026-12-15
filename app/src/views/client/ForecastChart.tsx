import type { Forecast } from '../../lib/forecast';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`;
}

interface Props {
  readonly forecast: Forecast;
  readonly height?: number;
  readonly dark?: boolean;
}

/** Banda p10–p90 con mediana; marca la semana más barata y la más cara. */
export function ForecastChart({ forecast, height = 150, dark = false }: Props) {
  const pts = forecast.points;
  const W = 320;
  const H = height;
  const pad = { l: 8, r: 8, t: 14, b: 22 };
  const lo = Math.min(...pts.map((p) => p.p10));
  const hi = Math.max(...pts.map((p) => p.p90));
  const x = (i: number) => pad.l + (i / Math.max(1, pts.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (H - pad.t - pad.b);
  const band = [...pts.map((p, i) => `${x(i)},${y(p.p90)}`), ...[...pts].reverse().map((p, i) => `${x(pts.length - 1 - i)},${y(p.p10)}`)].join(' ');
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.p50)}`).join(' ');
  const bi = pts.indexOf(forecast.bestWeek);
  const wi = pts.indexOf(forecast.worstWeek);
  const cnyStart = pts.findIndex((p) => p.activeDrivers.includes('cny-2027'));
  const cnyEnd = pts.length - 1 - [...pts].reverse().findIndex((p) => p.activeDrivers.includes('cny-2027'));
  const fg = dark ? '#e9e6df' : '#1b1d21';
  const accent = dark ? '#5eead4' : '#0f766e';

  return (
    <svg className="fc" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Pronóstico de costo puesto por semana con banda de incertidumbre">
      {cnyStart >= 0 && (
        <g>
          <rect x={x(cnyStart)} y={pad.t - 6} width={Math.max(4, x(cnyEnd) - x(cnyStart))} height={H - pad.t - pad.b + 6} fill="#e11d48" opacity={dark ? 0.16 : 0.08} rx="4" />
          <text x={x(cnyStart) + 4} y={pad.t + 4} fontSize="9" fill="#e11d48" fontWeight="700">Año Nuevo Chino</text>
        </g>
      )}
      <polygon points={band} fill={accent} opacity="0.16" />
      <path d={line} fill="none" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx={x(bi)} cy={y(forecast.bestWeek.p50)} r="5" fill={accent} stroke={dark ? '#111' : '#fff'} strokeWidth="2" />
      <circle cx={x(wi)} cy={y(forecast.worstWeek.p50)} r="4" fill="#e11d48" stroke={dark ? '#111' : '#fff'} strokeWidth="2" />
      {[0, Math.floor(pts.length / 2), pts.length - 1].map((i) => (
        <text key={i} x={x(i)} y={H - 6} fontSize="9.5" fill={fg} opacity="0.6" textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}>
          {shortDate(pts[i].weekIso)}
        </text>
      ))}
    </svg>
  );
}
