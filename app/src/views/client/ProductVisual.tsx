import { useState, type ReactNode } from 'react';
import type { CatalogItem, Illustration } from '../../data/catalog';

const INK = '#2a2c31';

function art(kind: Illustration): ReactNode {
  switch (kind) {
    case 'tee':
      return (
        <g>
          <path d="M62 52 L84 42 Q100 54 116 42 L138 52 L156 78 L136 88 L134 156 L66 156 L64 88 L44 78 Z" fill="#fbfaf7" stroke="#cfc6b6" strokeWidth="2" />
          <path d="M84 42 Q100 62 116 42" fill="none" stroke="#cfc6b6" strokeWidth="2" />
          <path d="M66 150 L134 150" stroke="#e4ddd0" strokeWidth="2" />
        </g>
      );
    case 'hoodie':
      return (
        <g>
          <path d="M60 60 Q100 28 140 60 L160 92 L142 100 L140 158 L60 158 L58 100 L40 92 Z" fill="#b8453a" />
          <path d="M78 52 Q100 78 122 52 Q118 30 100 30 Q82 30 78 52 Z" fill="#9c372e" />
          <rect x="76" y="118" width="48" height="24" rx="6" fill="#9c372e" />
          <g fill="#fff" opacity="0.9">
            <path d="M100 86 l6 12 h-12 z" /><path d="M100 94 l8 14 h-16 z" /><rect x="98" y="108" width="4" height="5" />
            <circle cx="80" cy="96" r="2.5" /><circle cx="120" cy="100" r="2.5" /><circle cx="88" cy="110" r="2" /><circle cx="114" cy="88" r="2" />
          </g>
          <path d="M92 66 v14 M108 66 v14" stroke="#f3d9d4" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'projector':
      return (
        <g>
          <path d="M150 92 L196 66 L196 150 L150 118 Z" fill="#fff" opacity="0.35" />
          <rect x="50" y="78" width="104" height="62" rx="16" fill="#f7f8fa" stroke="#c9d3dd" strokeWidth="2" />
          <circle cx="124" cy="109" r="20" fill={INK} />
          <circle cx="124" cy="109" r="12" fill="#3d5a78" />
          <circle cx="119" cy="104" r="4" fill="#9cc3e6" />
          <rect x="64" y="94" width="30" height="4" rx="2" fill="#d5dde6" />
          <rect x="64" y="104" width="22" height="4" rx="2" fill="#d5dde6" />
          <circle cx="70" cy="126" r="3" fill="#5fbf8f" />
        </g>
      );
    case 'lights': {
      const bulbs = [30, 52, 74, 96, 118, 140, 162];
      const colors = ['#ffd27a', '#ffe7a8', '#ffcf6b', '#fff0c2', '#ffd27a', '#ffe7a8', '#ffcf6b'];
      return (
        <g>
          <path d="M16 70 Q60 118 100 86 Q140 54 184 104" fill="none" stroke="#1c1b20" strokeWidth="3" />
          {bulbs.map((x, i) => {
            const y = 70 + Math.sin(i * 0.95) * 18 + i * 3;
            return (
              <g key={x}>
                <circle cx={x} cy={y + 14} r="14" fill={colors[i]} opacity="0.25" />
                <rect x={x - 3} y={y} width="6" height="6" fill="#1c1b20" />
                <ellipse cx={x} cy={y + 14} rx="6" ry="9" fill={colors[i]} />
              </g>
            );
          })}
          <path d="M20 140 Q70 176 120 148 Q160 126 190 150" fill="none" stroke="#1c1b20" strokeWidth="3" />
          {[40, 80, 120, 160].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={152 + (i % 2) * 6} r="12" fill="#ffe7a8" opacity="0.2" />
              <ellipse cx={x} cy={152 + (i % 2) * 6} rx="5" ry="8" fill="#ffd27a" />
            </g>
          ))}
        </g>
      );
    }
    case 'bottle':
      return (
        <g>
          <rect x="84" y="30" width="32" height="20" rx="5" fill="#3b4a40" />
          <rect x="80" y="48" width="40" height="8" rx="3" fill="#56695c" />
          <path d="M78 58 Q78 54 82 54 L118 54 Q122 54 122 58 L124 160 Q124 168 116 168 L84 168 Q76 168 76 160 Z" fill="#5d7f68" />
          <rect x="84" y="64" width="8" height="96" rx="4" fill="#fff" opacity="0.22" />
          <rect x="78" y="100" width="46" height="18" fill="#4d6c58" />
        </g>
      );
    case 'earbuds':
      return (
        <g>
          <rect x="58" y="92" width="84" height="62" rx="26" fill="#fbfbfd" stroke="#cfcbe0" strokeWidth="2" />
          <path d="M58 118 H142" stroke="#cfcbe0" strokeWidth="2" />
          <circle cx="100" cy="138" r="3" fill="#7dd3a8" />
          <g>
            <ellipse cx="76" cy="66" rx="14" ry="16" fill="#fbfbfd" stroke="#cfcbe0" strokeWidth="2" />
            <rect x="72" y="72" width="9" height="30" rx="4.5" fill="#fbfbfd" stroke="#cfcbe0" strokeWidth="2" />
            <ellipse cx="128" cy="60" rx="14" ry="16" fill="#fbfbfd" stroke="#cfcbe0" strokeWidth="2" />
            <rect x="124" y="66" width="9" height="30" rx="4.5" fill="#fbfbfd" stroke="#cfcbe0" strokeWidth="2" />
          </g>
        </g>
      );
    case 'ringlight':
      return (
        <g>
          <circle cx="100" cy="82" r="50" fill="none" stroke="#fff" strokeWidth="14" />
          <circle cx="100" cy="82" r="50" fill="none" stroke="#fff6dd" strokeWidth="6" opacity="0.8" />
          <rect x="88" y="58" width="24" height="44" rx="5" fill={INK} />
          <rect x="97" y="132" width="6" height="40" fill="#555" />
          <path d="M100 168 L76 190 M100 168 L124 190 M100 168 L100 192" stroke="#555" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'organizer':
      return (
        <g>
          <rect x="50" y="64" width="100" height="96" rx="6" fill="#fff" opacity="0.55" stroke="#fff" strokeWidth="2" />
          <path d="M50 96 H150 M50 128 H150" stroke="#fff" strokeWidth="3" />
          <rect x="60" y="44" width="8" height="36" rx="3" fill="#b5476b" />
          <rect x="74" y="50" width="8" height="30" rx="3" fill="#2a2c31" />
          <rect x="120" y="40" width="14" height="40" rx="6" fill="#e9b7c7" />
          <rect x="62" y="104" width="30" height="16" rx="3" fill="#c98a6f" />
          <circle cx="122" cy="112" r="9" fill="#f2c6a8" />
          <rect x="64" y="136" width="70" height="14" rx="4" fill="#d9a3b6" />
        </g>
      );
    case 'blocks':
      return (
        <g>
          {([
            [44, 120, '#e4572e'], [84, 120, '#2e86de'], [124, 120, '#f6c343'], [64, 84, '#27ae60'], [104, 84, '#e4572e'], [84, 48, '#2e86de'],
          ] as const).map(([x, y, c]) => (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="38" height="34" rx="4" fill={c} />
              <rect x={x + 6} y={y - 6} width="10" height="7" rx="2" fill={c} />
              <rect x={x + 22} y={y - 6} width="10" height="7" rx="2" fill={c} />
              <rect x={x} y={y} width="38" height="8" rx="4" fill="#fff" opacity="0.18" />
            </g>
          ))}
        </g>
      );
    case 'mug':
      return (
        <g>
          <path d="M94 40 q8 10 0 20 M108 34 q8 12 0 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <path d="M136 92 q30 0 30 24 q0 24 -30 24" fill="none" stroke="#fbf6f2" strokeWidth="10" />
          <rect x="56" y="70" width="84" height="98" rx="12" fill="#fbf6f2" />
          <rect x="56" y="70" width="84" height="16" rx="8" fill="#b3402b" />
          <g fill="#b3402b">
            <path d="M98 104 l8 14 h-16 z" /><path d="M98 114 l11 18 h-22 z" /><rect x="96" y="132" width="4" height="6" />
          </g>
          <circle cx="74" cy="120" r="3" fill="#b3402b" /><circle cx="122" cy="110" r="3" fill="#b3402b" /><circle cx="120" cy="146" r="3" fill="#b3402b" />
        </g>
      );
    default:
      return null;
  }
}

export function ProductVisual({ item, className = '' }: { item: CatalogItem; className?: string }) {
  const [failed, setFailed] = useState(false);
  const [a, b] = item.tone;
  if (item.image && !failed) {
    return <img className={`pv ${className}`} src={item.image} alt={item.name} loading="lazy" onError={() => setFailed(true)} />;
  }
  const gid = `g-${item.id}`;
  return (
    <svg className={`pv ${className}`} viewBox="0 0 200 200" role="img" aria-label={item.name} preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={gid} cx="35%" cy="25%" r="90%">
          <stop offset="0%" stopColor={a} />
          <stop offset="100%" stopColor={b} />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#${gid})`} />
      <ellipse cx="100" cy="176" rx="62" ry="8" fill="#000" opacity="0.12" />
      {art(item.illustration)}
    </svg>
  );
}
