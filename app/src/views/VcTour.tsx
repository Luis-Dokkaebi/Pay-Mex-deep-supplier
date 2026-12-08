import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Nav } from '../App';
import { AGENTS_33, SQUADS } from '../data/agents33';
import { itemById } from '../data/catalog';
import { DRIVERS, forecastCost } from '../lib/forecast';
import { rankQuotes } from '../lib/sourcing';
import { mxn } from '../components/ui';
import { ClientApp } from './client/ClientApp';
import { PhoneFrame } from './client/PhoneFrame';
import { ForecastChart, shortDate } from './client/ForecastChart';
import { TODAY } from './client/today';
import { ControlRoom } from './ControlRoom';
import './vc.css';
import { BrandMark } from './BrandMark';

interface Step {
  readonly id: string;
  readonly kicker: string;
  readonly title: string;
  readonly body: ReactNode;
}

const STEPS: readonly Step[] = [
  {
    id: 'portada',
    kicker: 'Kiilonova × Pay Mex',
    title: 'Comercio que sabe qué va a venderse y cuánto cuesta traerlo',
    body: (
      <>
        <p><b>Pay Mex</b> es la app donde los comercios de México descubren qué productos van a venderse en su estado, los importan desde cualquier país y conocen su costo puesto antes de pagar.</p>
        <p><b>Kiilonova</b> es la capa de inteligencia: Kiilonova Core orquesta 33 agentes especializados que despliegan enjambres de subagentes para investigar, cotizar, calcular y verificar.</p>
      </>
    ),
  },
  {
    id: 'cliente',
    kicker: '1 · Lo que ve el cliente',
    title: 'Una app que se siente como comprar, no como importar',
    body: (
      <>
        <p>Toca cualquier tarjeta para ver la ficha: precio puesto en México, margen, tendencia en TikTok, Instagram y Facebook, y similares en tendencia.</p>
        <p>Agrega al carrito: una chispa cae en la canasta y suena la caja registradora. En playeras, el descuento de 10% se activa solo desde 1,000 piezas.</p>
      </>
    ),
  },
  {
    id: 'tendencias',
    kicker: '2 · Métricas y tendencias',
    title: 'Descubrir la temporada deslizando',
    body: (
      <>
        <p>Hoy es 8 de diciembre de 2026. El sistema prioriza lo que el estado del cliente va a comprar para Navidad y Reyes.</p>
        <p>Desliza a la derecha para guardar y a la izquierda para pasar. Cada decisión entrena las recomendaciones del comercio.</p>
      </>
    ),
  },
  {
    id: 'swarm',
    kicker: '3 · Kiilonova Core',
    title: '33 agentes y enjambres que buscan donde nadie busca',
    body: (
      <>
        <p>Para 1,000 playeras, el Planner lanza subagentes en 8 países, incluidos mercados frontera como Bangladesh, Pakistán, Camboya y Egipto.</p>
        <p>Cada opción se compara puesta en México, con arancel según tratado comercial, riesgo país y verificación de la fábrica.</p>
      </>
    ),
  },
  {
    id: 'pronostico',
    kicker: '4 · Predicción de costos',
    title: 'Anticipar el precio antes de que se mueva',
    body: (
      <>
        <p>El costo se simula semana a semana con factores geopolíticos y estacionales: el Año Nuevo Chino del 6 de febrero de 2027, la temporada alta de flete, los aranceles a países sin tratado y la revisión del T-MEC.</p>
        <p>Cada factor declara su fuente y si está confirmado o por verificar.</p>
      </>
    ),
  },
  {
    id: 'decision',
    kicker: '5 · Decisión con humano en el ciclo',
    title: 'Comprar, esperar o negociar, siempre con razones',
    body: (
      <>
        <p>Esta es la consola de operación. El optimizador arma el frente de Pareto, el verificador recalcula todo y la política recomienda con condiciones explícitas de cambio.</p>
        <p>Ningún pago ni contrato ocurre sin aprobación humana.</p>
      </>
    ),
  },
  {
    id: 'matematica',
    kicker: '6 · Arquitectura matemática y negocio',
    title: 'Cómo piensa el sistema y cómo gana dinero',
    body: (
      <>
        <p>Los motores son deterministas y auditables: misma entrada, mismo resultado. Toda cifra lleva su supuesto y su estado de verificación.</p>
        <p>El negocio monetiza el flujo de compra, no la publicidad.</p>
      </>
    ),
  },
];

function Constellation() {
  const W = 520;
  const H = 420;
  const cx = W / 2;
  const cy = H / 2;
  const nodes = AGENTS_33.map((agent, i) => {
    const angle = (i / AGENTS_33.length) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 172 : 140;
    return { agent, x: cx + Math.cos(angle) * r * 1.12, y: cy + Math.sin(angle) * r * 0.86, color: SQUADS.find((s) => s.name === agent.squad)?.color ?? '#fff' };
  });
  return (
    <svg className="constellation" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kiilonova Core orquestando 33 agentes">
      <defs>
        <radialGradient id="core-g" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="25%" stopColor="#99f6e4" />
          <stop offset="70%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#042f2c" />
        </radialGradient>
      </defs>
      {nodes.map((n, i) => (
        <line key={`l-${n.agent.id}`} x1={cx} y1={cy} x2={n.x} y2={n.y} className="beam" stroke={n.color} style={{ animationDelay: `${(i % 11) * 0.27}s` }} />
      ))}
      <circle cx={cx} cy={cy} r="58" fill="url(#core-g)" className="core" />
      <text x={cx} y={cy - 4} textAnchor="middle" className="core-t1">Kiilonova</text>
      <text x={cx} y={cy + 13} textAnchor="middle" className="core-t2">CORE</text>
      {nodes.map((n) => (
        <g key={n.agent.id} className="node">
          <title>{`${n.agent.id} · ${n.agent.name}: ${n.agent.does}${n.agent.swarm ? ` (${n.agent.swarm})` : ''}`}</title>
          <circle cx={n.x} cy={n.y} r={n.agent.swarm ? 9 : 6.5} fill={n.agent.runsInDemo ? n.color : '#0b0d10'} stroke={n.color} strokeWidth="2" />
          {n.agent.swarm && [0, 1, 2].map((k) => (
            <circle key={k} cx={n.x + Math.cos(k * 2.1) * 15} cy={n.y + Math.sin(k * 2.1) * 15} r="2.2" fill={n.color} className="sub" style={{ animationDelay: `${k * 0.3}s` }} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function SwarmStage() {
  const tee = itemById('playera-algodon')!;
  const ranked = useMemo(() => rankQuotes(tee, 1000), [tee]);
  const china = ranked.find((r) => r.quote.country.code === 'CN');
  return (
    <div className="stage-swarm">
      <div className="stage-col">
        <Constellation />
        <ul className="squads">
          {SQUADS.map((s) => {
            const members = AGENTS_33.filter((a) => a.squad === s.name);
            return (
              <li key={s.name}>
                <i style={{ background: s.color }} />
                <b>{s.name}</b>
                <span>{members.length} agentes</span>
              </li>
            );
          })}
        </ul>
        <p className="legend"><i className="lg-on" /> corre en esta demo <i className="lg-off" /> integración en curso · <i className="lg-swarm" /> despliega enjambre</p>
      </div>
      <div className="stage-col">
        <h4>1,000 playeras 180 g · costo puesto en México por pieza</h4>
        <table className="vc-table">
          <thead>
            <tr><th>Origen</th><th>Puesto MX</th><th>vs China</th><th>Arancel</th><th>Fábrica</th><th>Entrega</th><th>Riesgo</th></tr>
          </thead>
          <tbody>
            {ranked.map((r, i) => (
              <tr key={r.quote.id} className={i === 0 ? 'is-best' : ''}>
                <td><span className="flag">{r.quote.country.flag}</span> {r.quote.country.name}{r.quote.country.frontier && <em>frontera</em>}</td>
                <td><b>{mxn(r.perUnitMXN, true)}</b></td>
                <td className={china && r.perUnitMXN < china.perUnitMXN ? 'neg' : 'pos'}>{china ? `${r.perUnitMXN <= china.perUnitMXN ? '' : '+'}${Math.round((r.perUnitMXN / china.perUnitMXN - 1) * 100)}%` : '—'}</td>
                <td>{Math.round(r.tariffRate.mode * 100)}%{r.quote.country.agreement && <em>{r.quote.country.agreement}</em>}</td>
                <td className={`ver ver-${r.quote.verification === 'sin verificar' ? 'no' : 'ok'}`}>{r.quote.verification}</td>
                <td>{r.leadDays} d</td>
                <td>{Math.round(r.quote.country.risk * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="note">Ordenado por costo ajustado por riesgo: una fábrica sin verificar no se recomienda aunque sea la más barata. Vietnam baja el arancel vía CPTPP solo si acredita origen («yarn-forward»). Cotizaciones de ejemplo; aranceles por validar en DOF/TIGIE.</p>
      </div>
    </div>
  );
}

function ForecastStage() {
  const proj = itemById('mini-proyector')!;
  const f = useMemo(() => forecastCost({ baseUnitMXN: proj.unitPriceMXN, startIso: TODAY, weeks: 16, fxWeeklyVol: 0.012, seed: 11 }), [proj]);
  return (
    <div className="stage-forecast">
      <div className="fc-card">
        <div className="fc-head">
          <div>
            <small>Mini proyector 1080p · costo puesto por pieza</small>
            <b>{mxn(f.points[0].p50, true)} hoy</b>
          </div>
          <div className="fc-best">
            <small>Mejor semana para cerrar</small>
            <b>{shortDate(f.bestWeek.weekIso)} · {mxn(f.bestWeek.p50, true)}</b>
          </div>
        </div>
        <ForecastChart forecast={f} height={190} dark />
        <p className="note">Banda p10–p90 de {f.iterations.toLocaleString('es-MX')} simulaciones por semana (semilla {f.seed}). Diferencia entre la mejor y la peor semana: {f.savingVsWorstPct.toFixed(1)}%.</p>
      </div>
      <ul className="drivers">
        {DRIVERS.map((d) => (
          <li key={d.id}>
            <span className={`kind kind-${d.kind}`}>{d.kind}</span>
            <b>{d.label}</b>
            <p>{d.detail}</p>
            <small>{shortDate(d.startIso)} – {shortDate(d.endIso)} · impacto {Math.round(d.impact.min * 100)}% a {Math.round(d.impact.max * 100)}% · <em className={d.status === 'confirmado' ? 'ok' : 'pend'}>{d.status}</em></small>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FORMULAS: readonly { title: string; expr: string; text: string }[] = [
  { title: 'Costo puesto', expr: 'C = (P·TC + F + S)(1 + IGI + DTA) + IVA + A + L + c', text: 'Producto, flete, seguro, arancel según tratado, DTA, IVA de importación, agente aduanal, última milla y contingencia.' },
  { title: 'Monte Carlo', expr: 'Cᵢ ~ Tri(min, moda, máx),  i = 1…2,000', text: 'Cada insumo incierto es un rango; se reportan p5, p50 y p95, nunca un solo número.' },
  { title: 'Frente de Pareto', expr: 'min { E[C] + λ·σ,  T,  riesgo,  capital }', text: 'Se descartan opciones dominadas; se recomienda el mejor equilibrio ajustado por riesgo.' },
  { title: 'Pronóstico', expr: 'Cₜ = C₀ · FXₜ · (1 + Σ impactoₖ·𝟙[t ∈ ventanaₖ])', text: 'Factores geopolíticos y estacionales con ventana, rango y estado de verificación.' },
  { title: 'Score de oportunidad', expr: 'S = Σ wⱼ·xⱼ − penalizaciones,  con cobertura', text: 'Heurístico sin calibrar hasta tener ventas verificadas; lo dice en pantalla.' },
  { title: 'Gobernanza', expr: 'retador → sombra → canario → campeón', text: 'Una política nueva solo asciende si mejora sin romper límites; si empeora, rollback.' },
];

const REVENUE: readonly { title: string; text: string }[] = [
  { title: 'Comisión por pedido', text: 'Sobre el valor de cada importación gestionada en la app.' },
  { title: 'Servicios de importación', text: 'Flete, despacho aduanal, inspección y financiamiento del anticipo.' },
  { title: 'Suscripción para comercios', text: 'Radar por estado, alertas de precio y pronósticos.' },
  { title: 'Licencia Kiilonova Core', text: 'El mismo enjambre de agentes para otras industrias.' },
];

function MathStage() {
  return (
    <div className="stage-math">
      <div className="formulas">
        {FORMULAS.map((f) => (
          <article key={f.title}>
            <small>{f.title}</small>
            <code>{f.expr}</code>
            <p>{f.text}</p>
          </article>
        ))}
      </div>
      <div className="revenue">
        <h4>Modelo de ingresos</h4>
        {REVENUE.map((r) => (
          <div key={r.title}><b>{r.title}</b><span>{r.text}</span></div>
        ))}
      </div>
    </div>
  );
}

export function VcTour({ nav }: { nav: Nav }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const go = (i: number) => setStep(Math.max(0, Math.min(STEPS.length - 1, i)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`vc vc-${current.id}`}>
      <aside className="vc-side">
        <div className="vc-brand">
          <span className="kn-orb"><BrandMark label="Logotipo" /></span>
          <div>
            <b>Kiilonova</b>
            <small>× Pay Mex</small>
          </div>
        </div>
        <div className="vc-copy" key={current.id}>
          <span className="vc-kicker">{current.kicker}</span>
          <h1>{current.title}</h1>
          {current.body}
        </div>
        <nav className="vc-steps" aria-label="Pasos del recorrido">
          {STEPS.map((s, i) => (
            <button key={s.id} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}>
              <i>{i === 0 ? '●' : i}</i><span>{s.kicker.replace(/^\d · /, '')}</span>
            </button>
          ))}
        </nav>
        <div className="vc-nav">
          <button onClick={() => go(step - 1)} disabled={step === 0}>Anterior</button>
          <button className="primary" onClick={() => go(step + 1)} disabled={step === STEPS.length - 1}>{step === 0 ? 'Comenzar recorrido' : 'Siguiente'}</button>
        </div>
        <p className="vc-disclaimer">Demo del producto con datos de ejemplo. <button className="link" onClick={() => nav.go('resumen')}>Consola de operación</button></p>
      </aside>

      <section className="vc-stage" aria-live="polite">
        {current.id === 'portada' && (
          <div className="stage-cover">
            <PhoneFrame><ClientApp initialState="CDMX" /></PhoneFrame>
            <div className="cover-facts">
              <div><b>32</b><span>estados con radar de demanda</span></div>
              <div><b>33</b><span>agentes especializados</span></div>
              <div><b>8</b><span>países de abastecimiento</span></div>
              <div><b>2,000</b><span>escenarios por cotización</span></div>
            </div>
          </div>
        )}
        {current.id === 'cliente' && <PhoneFrame><ClientApp key="c1" initialState="CDMX" /></PhoneFrame>}
        {current.id === 'tendencias' && <PhoneFrame><ClientApp key="c2" initialTab="tendencias" initialState="NL" /></PhoneFrame>}
        {current.id === 'swarm' && <SwarmStage />}
        {current.id === 'pronostico' && <ForecastStage />}
        {current.id === 'decision' && <div className="stage-console"><ControlRoom nav={nav} /></div>}
        {current.id === 'matematica' && <MathStage />}
      </section>
    </div>
  );
}
