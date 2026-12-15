import { useRef, useState, type PointerEvent } from 'react';
import { CATALOG, type CatalogItem } from '../../data/catalog';
import { stateByCode } from '../../lib/geo';
import { mxn } from '../../components/ui';
import { ProductVisual } from './ProductVisual';
import { CHRISTMAS, REYES, daysUntil } from './today';

interface Props {
  readonly stateCode: string | null;
  readonly saved: readonly string[];
  readonly onLike: (id: string, from: HTMLElement) => void;
  readonly onOpen: (id: string) => void;
  readonly onGoSaved: () => void;
}

const THRESHOLD = 90;

function deckFor(stateCode: string | null): CatalogItem[] {
  const seasonal = CATALOG.filter((c) => c.christmas);
  const local = (c: CatalogItem) => (stateCode && c.topStates.includes(stateCode) ? 1 : 0);
  return [...seasonal].sort((a, b) => local(b) - local(a) || b.trend.growthPct - a.trend.growthPct);
}

export function SwipeDeck({ stateCode, saved, onLike, onOpen, onGoSaved }: Props) {
  const deck = deckFor(stateCode);
  const [index, setIndex] = useState(0);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<'left' | 'right' | null>(null);
  const start = useRef<number | null>(null);
  const likeRef = useRef<HTMLButtonElement>(null);
  const current = deck[index];
  const next = deck[index + 1];
  const stateName = stateCode ? stateByCode(stateCode)?.name : null;

  const decide = (dir: 'left' | 'right') => {
    if (!current || leaving) return;
    if (dir === 'right' && likeRef.current) onLike(current.id, likeRef.current);
    setLeaving(dir);
    window.setTimeout(() => {
      setIndex((i) => i + 1);
      setDx(0);
      setLeaving(null);
    }, 260);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    start.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current !== null) setDx(e.clientX - start.current);
  };
  const onUp = () => {
    if (start.current === null) return;
    start.current = null;
    if (dx > THRESHOLD) decide('right');
    else if (dx < -THRESHOLD) decide('left');
    else if (Math.abs(dx) < 6 && current) onOpen(current.id);
    else setDx(0);
  };

  const offset = leaving === 'right' ? 420 : leaving === 'left' ? -420 : dx;

  return (
    <div className="trends">
      <header className="trends-head">
        <h2>Métricas y tendencias</h2>
        <p>Lo que {stateName ? `${stateName} va` : 'México va'} a comprar esta temporada</p>
      </header>
      <div className="kpis">
        <div><b>{daysUntil(CHRISTMAS)}</b><small>días para Navidad</small></div>
        <div><b>{daysUntil(REYES)}</b><small>días para Reyes</small></div>
        <div><b>10–15 dic</b><small>pico de pedidos</small></div>
      </div>

      <div className="deck" aria-live="polite">
        {next && (
          <article className="swipe-card is-next" aria-hidden="true">
            <ProductVisual item={next} />
          </article>
        )}
        {current ? (
          <div
            className={`swipe-card ${leaving ? 'is-leaving' : ''}`}
            style={{ transform: `translateX(${offset}px) rotate(${offset / 18}deg)`, transition: start.current === null ? 'transform 260ms ease' : 'none' }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            role="group"
            aria-label={`${current.name}. Desliza a la derecha para guardar o a la izquierda para pasar.`}
          >
            <ProductVisual item={current} />
            <span className="stamp stamp-like" style={{ opacity: Math.max(0, Math.min(1, dx / THRESHOLD)) }}>LO VENDO</span>
            <span className="stamp stamp-nope" style={{ opacity: Math.max(0, Math.min(1, -dx / THRESHOLD)) }}>PASO</span>
            <div className="swipe-info">
              <div className="swipe-top">
                <span className="season">{current.trend.season}</span>
                <span className="trend-up">▲ {current.trend.growthPct}%</span>
              </div>
              <h3>{current.name}</h3>
              <p>Pico {current.trend.peak} · {mxn(current.unitPriceMXN, true)}/pza · venta {mxn(current.retailMXN)}</p>
              <p className="swipe-states">{current.topStates.slice(0, 3).map((c) => stateByCode(c)?.name ?? c).join(' · ')}</p>
            </div>
          </div>
        ) : (
          <div className="deck-done">
            <b>¡Listo!</b>
            <p>Guardaste {saved.length} {saved.length === 1 ? 'producto' : 'productos'} para esta temporada.</p>
            <button className="btn-primary" onClick={onGoSaved}>Ver guardados</button>
            <button className="btn-ghost" onClick={() => setIndex(0)}>Volver a empezar</button>
          </div>
        )}
      </div>

      {current && (
        <div className="deck-actions">
          <button className="round nope" onClick={() => decide('left')} aria-label="Pasar">✕</button>
          <button className="round info" onClick={() => onOpen(current.id)} aria-label="Ver detalle">i</button>
          <button ref={likeRef} className="round like" onClick={() => decide('right')} aria-label="Guardar">♥</button>
        </div>
      )}
      <p className="deck-count">{Math.min(index + 1, deck.length)} de {deck.length}</p>
    </div>
  );
}
