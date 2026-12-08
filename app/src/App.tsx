import { useEffect, useState } from 'react';
import { Overview } from './views/Overview';
import { Radar } from './views/Radar';
import { ProductIntel } from './views/ProductIntel';
import { ControlRoom } from './views/ControlRoom';
import { Agents } from './views/Agents';
import { Governance } from './views/Governance';
import { MobileUser } from './views/MobileUser';
import { Research } from './views/Research';
import { PRODUCTS } from './data/demo';
import { VcTour } from './views/VcTour';
import { ClientApp } from './views/client/ClientApp';
import { PhoneFrame } from './views/client/PhoneFrame';
import { BrandMark } from './views/BrandMark';

const VIEWS = [
  { id: 'vc', label: 'Recorrido para inversionistas' },
  { id: 'app', label: 'App del cliente' },
  { id: 'resumen', label: 'Resumen' },
  { id: 'radar', label: 'Radar México' },
  { id: 'producto', label: 'Product Intelligence' },
  { id: 'control', label: 'Transaction Control Room' },
  { id: 'agentes', label: 'Swarm · Agentes' },
  { id: 'gobernanza', label: 'Gobernanza' },
  { id: 'usuario', label: 'Ver como usuario' },
  { id: 'investigacion', label: 'Investigación' },
] as const;

export type ViewId = (typeof VIEWS)[number]['id'];

export interface Selection {
  readonly productId: string;
  readonly stateCode: string;
}

export interface Nav {
  readonly go: (view: ViewId, patch?: Partial<Selection>) => void;
  readonly selection: Selection;
  readonly setSelection: (patch: Partial<Selection>) => void;
}

function readHash(): ViewId {
  const h = window.location.hash.replace('#/', '');
  return (VIEWS.find((v) => v.id === h)?.id ?? 'vc') as ViewId;
}

export function App() {
  const [view, setView] = useState<ViewId>(readHash);
  const [selection, setSel] = useState<Selection>({ productId: PRODUCTS[0].id, stateCode: 'CDMX' });

  useEffect(() => {
    const onHash = () => setView(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setSelection = (patch: Partial<Selection>) => setSel((s) => ({ ...s, ...patch }));
  const nav: Nav = {
    selection,
    setSelection,
    go: (v, patch) => {
      if (patch) setSelection(patch);
      window.location.hash = `#/${v}`;
      window.scrollTo({ top: 0 });
    },
  };

  if (view === 'vc') return <VcTour nav={nav} />;
  if (view === 'app') {
    return (
      <div className="app-stage">
        <PhoneFrame><ClientApp /></PhoneFrame>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <span className="brand-mark"><BrandMark label="Logotipo" /></span>
          <div>
            <strong>Pay Mex</strong>
            <small>Swarm Orchestrator</small>
          </div>
        </div>
        <nav aria-label="Secciones">
          {VIEWS.map((v) => (
            <a key={v.id} href={`#/${v.id}`} className={view === v.id ? 'active' : ''} aria-current={view === v.id ? 'page' : undefined}>
              {v.label}
            </a>
          ))}
        </nav>
        <p className="rail-note">
          Demo con <b>datos de ejemplo</b>. Ninguna compra real se ejecuta desde esta app.
        </p>
      </aside>
      <main className="main">
        <div className="sim-banner" role="note">
          Consola de operación · entorno de demostración con datos de ejemplo. Motores de cálculo reales y deterministas.
        </div>
        {view === 'resumen' && <Overview nav={nav} />}
        {view === 'radar' && <Radar nav={nav} />}
        {view === 'producto' && <ProductIntel nav={nav} />}
        {view === 'control' && <ControlRoom nav={nav} />}
        {view === 'agentes' && <Agents />}
        {view === 'gobernanza' && <Governance />}
        {view === 'usuario' && <MobileUser nav={nav} />}
        {view === 'investigacion' && <Research />}
      </main>
    </div>
  );
}
