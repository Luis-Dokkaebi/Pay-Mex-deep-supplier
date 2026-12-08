import { useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { CATALOG, itemById, type CatalogItem } from '../../data/catalog';
import { MX_STATES, approximateState, stateByCode } from '../../lib/geo';
import { normalizeQty, removeLine, upsertLine, type CartLine } from '../../lib/pricing';
import { mxn } from '../../components/ui';
import { ProductVisual } from './ProductVisual';
import { ProductSheet } from './ProductSheet';
import { SourcingSheet } from './SourcingSheet';
import { SwipeDeck } from './SwipeDeck';
import { CartTab } from './CartTab';
import { BagIcon, PinIcon, SoundIcon, TabIcon, type TabIconName } from './icons';
import { playCashRegister, prefersReducedMotion } from './feedback';
import { CHRISTMAS, daysUntil, longToday } from './today';
import './client.css';
import { BrandMark } from '../BrandMark';

export type ClientTab = 'inicio' | 'tendencias' | 'guardados' | 'carrito';

const TABS: readonly { id: ClientTab; label: string; icon: TabIconName }[] = [
  { id: 'inicio', label: 'Inicio', icon: 'home' },
  { id: 'tendencias', label: 'Tendencias', icon: 'flame' },
  { id: 'guardados', label: 'Guardados', icon: 'heart' },
  { id: 'carrito', label: 'Carrito', icon: 'bag' },
];

const FILTERS = ['Todo', 'Navidad', 'Playeras', 'Electrónica', 'Hogar', 'Juguetes'] as const;
type Filter = (typeof FILTERS)[number];

interface Spark {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

type GeoStatus = 'ask' | 'locating' | 'denied' | 'done';

interface Props {
  readonly initialTab?: ClientTab;
  readonly initialState?: string | null;
}

function rankFor(stateCode: string | null, items: readonly CatalogItem[]): CatalogItem[] {
  const local = (c: CatalogItem) => (stateCode && c.topStates.includes(stateCode) ? 2 - c.topStates.indexOf(stateCode) * 0.2 : 0);
  return [...items].sort((a, b) => local(b) - local(a) || b.trend.growthPct - a.trend.growthPct);
}

function matches(item: CatalogItem, f: Filter): boolean {
  if (f === 'Todo') return true;
  if (f === 'Navidad') return item.christmas;
  if (f === 'Playeras') return item.category === 'Playeras' || item.category === 'Sudaderas';
  if (f === 'Electrónica') return item.category === 'Electrónica' || item.category === 'Audio';
  return item.category === f;
}

export function ClientApp({ initialTab = 'inicio', initialState = null }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const cartBtn = useRef<HTMLButtonElement>(null);
  const savedTab = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<ClientTab>(initialTab);
  const [cart, setCart] = useState<readonly CartLine[]>([]);
  const [saved, setSaved] = useState<readonly string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [sourcing, setSourcing] = useState<{ id: string; qty: number } | null>(null);
  const [stateCode, setStateCode] = useState<string | null>(initialState);
  const [geo, setGeo] = useState<GeoStatus>(initialState ? 'done' : 'ask');
  const [filter, setFilter] = useState<Filter>('Todo');
  const [muted, setMuted] = useState(false);
  const [sparks, setSparks] = useState<readonly Spark[]>([]);
  const [bump, setBump] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const units = cart.reduce((a, l) => a + l.qty, 0);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 1800);
  };

  const fly = (from: HTMLElement, to: HTMLElement | null) => {
    const base = root.current?.getBoundingClientRect();
    const a = from.getBoundingClientRect();
    const b = to?.getBoundingClientRect();
    const land = () => {
      playCashRegister(muted);
      setBump((n) => n + 1);
    };
    if (!base || !b || prefersReducedMotion()) {
      land();
      return;
    }
    const spark: Spark = {
      id: Date.now() + Math.random(),
      x: a.left + a.width / 2 - base.left,
      y: a.top + a.height / 2 - base.top,
      dx: b.left + b.width / 2 - (a.left + a.width / 2),
      dy: b.top + b.height / 2 - (a.top + a.height / 2),
    };
    setSparks((s) => [...s, spark]);
    window.setTimeout(land, 620);
    window.setTimeout(() => setSparks((s) => s.filter((x) => x.id !== spark.id)), 900);
  };

  const addToCart = (id: string, qty: number, from: HTMLElement) => {
    const item = itemById(id);
    if (!item) return;
    setCart((c) => upsertLine(c, id, normalizeQty(qty, item.moq)));
    fly(from, cartBtn.current);
    flash(`${item.name.split(' ').slice(0, 3).join(' ')} · ${normalizeQty(qty, item.moq).toLocaleString('es-MX')} pzs en el carrito`);
  };

  const toggleSave = (id: string, from: HTMLElement) => {
    const isSaved = saved.includes(id);
    setSaved((s) => (isSaved ? s.filter((x) => x !== id) : [...s, id]));
    if (!isSaved) fly(from, cartBtn.current);
  };

  const like = (id: string, from: HTMLElement) => {
    if (saved.includes(id)) return;
    setSaved((s) => [...s, id]);
    fly(from, savedTab.current);
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo('denied');
      return;
    }
    setGeo('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Coordenadas usadas solo aquí y descartadas: se guarda únicamente el estado.
        const hit = approximateState(pos.coords.latitude, pos.coords.longitude);
        if (hit) {
          setStateCode(hit.state.code);
          setGeo('done');
        } else setGeo('denied');
      },
      () => setGeo('denied'),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  };

  const openItem = (id: string) => setOpen(id);
  const quickAdd = (e: MouseEvent<HTMLButtonElement>, item: CatalogItem) => {
    e.stopPropagation();
    addToCart(item.id, item.category === 'Playeras' ? 1000 : item.moq, e.currentTarget);
  };
  const quickSave = (e: MouseEvent<HTMLButtonElement>, id: string) => {
    e.stopPropagation();
    toggleSave(id, e.currentTarget);
  };
  const keyOpen = (e: KeyboardEvent<HTMLElement>, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openItem(id);
    }
  };

  const stateName = stateCode ? stateByCode(stateCode)?.name : null;
  const list = rankFor(stateCode, CATALOG.filter((c) => matches(c, filter)));
  const savedItems = saved.map(itemById).filter((x): x is CatalogItem => Boolean(x));
  const openItemData = open ? itemById(open) : undefined;
  const sourcingItem = sourcing ? itemById(sourcing.id) : undefined;

  const card = (item: CatalogItem) => (
    <article key={item.id} className="pcard" role="button" tabIndex={0} onClick={() => openItem(item.id)} onKeyDown={(e) => keyOpen(e, item.id)} aria-label={`Ver ${item.name}`}>
      <div className="pcard-img">
        <ProductVisual item={item} />
        <span className={`pcard-trend ${item.trend.growthPct >= 0 ? 'up' : 'down'}`}>{item.trend.growthPct >= 0 ? '▲' : '▼'} {Math.abs(item.trend.growthPct)}%</span>
        <button className={`pcard-heart ${saved.includes(item.id) ? 'is-on' : ''}`} onClick={(e) => quickSave(e, item.id)} aria-pressed={saved.includes(item.id)} aria-label="Guardar">
          {saved.includes(item.id) ? '♥' : '♡'}
        </button>
      </div>
      <div className="pcard-body">
        <span className="pcard-name">{item.name}</span>
        <span className="pcard-price">{mxn(item.unitPriceMXN, true)}<small>/pza</small></span>
        <span className="pcard-meta">Mín. {item.moq} · vende a {mxn(item.retailMXN)}</span>
        {item.category === 'Playeras' && <span className="pcard-promo">−10% desde 1,000</span>}
      </div>
      <button className="pcard-add" onClick={(e) => quickAdd(e, item)} aria-label={`Agregar ${item.name} al carrito`}>+</button>
    </article>
  );

  return (
    <div className="capp" ref={root}>
      <header className="cbar">
        <div className="cbrand">
          <span className="clogo"><BrandMark /></span>
          <div>
            <b>Pay Mex</b>
            <button className="loc" onClick={() => setGeo('ask')}>
              <PinIcon /> {stateName ?? 'Elige tu estado'}
            </button>
          </div>
        </div>
        <div className="cbar-actions">
          <button className="icon-btn" onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
            <SoundIcon muted={muted} />
          </button>
          <button ref={cartBtn} key={bump} className={`cart-btn ${bump ? 'is-bump' : ''}`} onClick={() => setTab('carrito')} aria-label={`Carrito, ${units} piezas`}>
            <BagIcon />
            {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
          </button>
        </div>
      </header>

      <main className="cmain">
        {tab === 'inicio' && (
          <div className="home">
            {geo !== 'done' && (
              <section className="consent-card">
                <b>Recomendaciones para tu estado</b>
                <p>Usamos tu ubicación una sola vez para saber tu estado. No guardamos coordenadas.</p>
                <div className="consent-actions">
                  <button className="btn-primary" onClick={locate} disabled={geo === 'locating'}>{geo === 'locating' ? 'Ubicando…' : 'Usar ubicación aproximada'}</button>
                  <select
                    aria-label="Elegir estado"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setStateCode(e.target.value);
                        setGeo('done');
                      }
                    }}
                  >
                    <option value="">Elegir estado…</option>
                    {MX_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                  </select>
                </div>
                {geo === 'denied' && <small className="warn-sm">No pudimos ubicarte. Elige tu estado de la lista.</small>}
                {stateCode && <button className="link-btn" onClick={() => setGeo('done')}>Mantener {stateName}</button>}
              </section>
            )}

            <p className="greet">{longToday()}</p>
            <h1 className="home-title">{stateName ? <>Lo que se va a vender en <em>{stateName}</em></> : <>Lo que México va a comprar esta Navidad</>}</h1>

            <section className="hero-promo" onClick={() => openItem('playera-algodon')} role="button" tabIndex={0} onKeyDown={(e) => keyOpen(e, 'playera-algodon')}>
              <div>
                <span className="eyebrow">Faltan {daysUntil(CHRISTMAS)} días para Navidad</span>
                <b>−10% en playeras</b>
                <span>en pedidos desde 1,000 piezas</span>
              </div>
              <div className="hero-promo-img"><ProductVisual item={itemById('playera-algodon')!} /></div>
            </section>

            <div className="chips" role="tablist" aria-label="Categorías">
              {FILTERS.map((f) => (
                <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'chip is-on' : 'chip'} onClick={() => setFilter(f)}>{f}</button>
              ))}
            </div>

            <div className="grid">{list.map(card)}</div>
          </div>
        )}

        {tab === 'tendencias' && (
          <SwipeDeck stateCode={stateCode} saved={saved} onLike={like} onOpen={openItem} onGoSaved={() => setTab('guardados')} />
        )}

        {tab === 'guardados' && (
          savedItems.length === 0 ? (
            <div className="empty">
              <b>Aún no guardas productos</b>
              <p>Desliza en Tendencias o toca ♡ en cualquier producto.</p>
              <button className="btn-primary" onClick={() => setTab('tendencias')}>Ir a Tendencias</button>
            </div>
          ) : (
            <div className="home">
              <h2 className="tab-title">Guardados</h2>
              <div className="grid">{savedItems.map(card)}</div>
            </div>
          )
        )}

        {tab === 'carrito' && (
          <CartTab
            cart={cart}
            onQty={(id, q) => setCart((c) => upsertLine(c, id, q))}
            onRemove={(id) => setCart((c) => removeLine(c, id))}
            onOpen={openItem}
            onBrowse={() => setTab('inicio')}
            onPlaced={() => setCart([])}
          />
        )}
      </main>

      <nav className="tabbar" aria-label="Secciones de la app">
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={t.id === 'guardados' ? savedTab : undefined}
            className={tab === t.id ? 'is-on' : ''}
            onClick={() => {
              setTab(t.id);
              setOpen(null);
            }}
            aria-current={tab === t.id ? 'page' : undefined}
          >
            <TabIcon name={t.icon} active={tab === t.id} />
            <span>{t.label}</span>
            {t.id === 'guardados' && saved.length > 0 && <i className="dot-badge">{saved.length}</i>}
          </button>
        ))}
      </nav>

      {openItemData && (
        <ProductSheet
          key={openItemData.id}
          item={openItemData}
          isSaved={saved.includes(openItemData.id)}
          cartQty={cart.find((l) => l.productId === openItemData.id)?.qty ?? null}
          onClose={() => setOpen(null)}
          onOpen={openItem}
          onSave={toggleSave}
          onAdd={addToCart}
          onSource={(id, qty) => setSourcing({ id, qty })}
        />
      )}
      {sourcingItem && sourcing && <SourcingSheet item={sourcingItem} units={sourcing.qty} onClose={() => setSourcing(null)} />}

      {toast && <div className="toast" role="status">{toast}</div>}
      <div className="spark-layer" aria-hidden="true">
        {sparks.map((s) => (
          <span key={s.id} className="spark" style={{ left: s.x, top: s.y, ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px` }}>
            <i /><i /><i /><i />
          </span>
        ))}
      </div>
    </div>
  );
}
