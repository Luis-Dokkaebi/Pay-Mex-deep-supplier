import { MX_STATES } from '../lib/geo';

interface MexicoGridProps {
  /** Intensidad 0–1 por estado; null = sin datos (se muestra rayado, nunca como 0). */
  readonly intensities: Readonly<Record<string, number | null>>;
  readonly selected: string | null;
  readonly onSelect: (code: string) => void;
}

const CELL = 64;
const GAP = 6;

function fill(v: number | null): string {
  if (v === null) return 'url(#nodata)';
  const light = 92 - Math.round(v * 52);
  return `hsl(172 62% ${light}%)`;
}

/** Cartograma esquemático de las 32 entidades (no es un mapa a escala). */
export function MexicoGrid({ intensities, selected, onSelect }: MexicoGridProps) {
  const cols = Math.max(...MX_STATES.map((s) => s.col)) + 1;
  const rows = Math.max(...MX_STATES.map((s) => s.row)) + 1;
  const w = cols * (CELL + GAP);
  const h = rows * (CELL + GAP);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-grid" role="group" aria-label="Cartograma de las 32 entidades federativas">
      <defs>
        <pattern id="nodata" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--surface-2)" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="var(--line)" strokeWidth="3" />
        </pattern>
      </defs>
      {MX_STATES.map((s) => {
        const v = intensities[s.code] ?? null;
        const x = s.col * (CELL + GAP);
        const y = s.row * (CELL + GAP);
        const isSel = selected === s.code;
        return (
          <g
            key={s.code}
            className="mx-cell"
            role="button"
            tabIndex={0}
            aria-pressed={isSel}
            aria-label={`${s.name}: ${v === null ? 'sin datos' : `intensidad ${Math.round(v * 100)}%`}`}
            onClick={() => onSelect(s.code)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(s.code)}
          >
            <title>{`${s.name} — ${v === null ? 'sin datos' : `${Math.round(v * 100)}% del máximo observado`}`}</title>
            <rect x={x} y={y} width={CELL} height={CELL} rx={10} fill={fill(v)} stroke={isSel ? 'var(--accent-strong)' : 'var(--line)'} strokeWidth={isSel ? 3 : 1} />
            <text x={x + CELL / 2} y={y + CELL / 2 + 5} textAnchor="middle" className={v !== null && v > 0.55 ? 'mx-label mx-label-dark' : 'mx-label'}>
              {s.code}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
