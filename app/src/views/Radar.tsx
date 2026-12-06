import { useState } from 'react';
import type { Nav } from '../App';
import { MexicoGrid } from '../components/MexicoGrid';
import { Badge, Card, PageHead, Stat } from '../components/ui';
import { DEMO_COMMENTS, DEMO_DATA_AS_OF, DEMO_SIGNALS, PRODUCTS } from '../data/demo';
import { MX_STATES, stateByCode } from '../lib/geo';
import { aggregateByState, classifyComment, intensity, LEVEL_LABEL, type SignalLevel } from '../lib/signals';

const PERIODS = [
  { id: 'all', label: 'Noviembre completo', since: undefined },
  { id: '14', label: 'Últimos 14 días', since: '2026-11-17' },
  { id: '7', label: 'Últimos 7 días', since: '2026-11-24' },
] as const;

const LEVELS: readonly SignalLevel[] = ['promocion', 'intencion', 'compra_reportada', 'compra_confirmada'];

export function Radar({ nav }: { nav: Nav }) {
  const [productId, setProductId] = useState<string>('all');
  const [periodId, setPeriodId] = useState<(typeof PERIODS)[number]['id']>('all');
  const [comment, setComment] = useState('');
  const { stateCode } = nav.selection;
  const since = PERIODS.find((p) => p.id === periodId)?.since;
  const signals = productId === 'all' ? DEMO_SIGNALS : DEMO_SIGNALS.filter((s) => s.productId === productId);

  const aggs = MX_STATES.map((s) => aggregateByState(signals, s.code, since));
  const maxSample = Math.max(0, ...aggs.map((a) => a.sampleSize));
  const intensities = Object.fromEntries(aggs.map((a) => [a.stateCode, intensity(a, maxSample)]));
  const covered = aggs.filter((a) => a.sampleSize > 0).length;
  const agg = aggregateByState(signals, stateCode, since);
  const state = stateByCode(stateCode);

  const ranking = PRODUCTS.map((p) => ({
    p,
    a: aggregateByState(DEMO_SIGNALS.filter((s) => s.productId === p.id), stateCode, since),
  }))
    .filter((r) => r.a.sampleSize > 0)
    .sort((x, y) => y.a.counts.intencion - x.a.counts.intencion);

  const posts = signals.filter((s) => s.stateCode === stateCode && s.level === 'promocion' && (!since || s.publishedAt >= since)).slice(0, 6);
  const verdict = comment.trim() ? classifyComment(comment) : undefined;

  return (
    <>
      <PageHead
        title="Radar de oportunidades — México"
        subtitle="Señales agregadas por entidad. Promoción, intención y compra se cuentan por separado. Estados sin datos aparecen rayados: no se rellenan."
        badges={
          <>
            <Badge tone="sim">SIMULACIÓN</Badge>
            <Badge tone="integ">Fuentes sociales: REQUIERE INTEGRACIÓN</Badge>
          </>
        }
      />

      <div className="filters">
        <label>
          Producto
          <select value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="all">Todos</option>
            {PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          Periodo
          <select value={periodId} onChange={(e) => setPeriodId(e.target.value as typeof periodId)}>
            {PERIODS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
        </label>
        <span className="muted">Cobertura: {covered}/32 entidades con datos · captura {DEMO_DATA_AS_OF}</span>
      </div>

      <div className="grid-map">
        <Card title="Cartograma de 32 entidades" aside={<small>Esquemático, no a escala</small>}>
          <MexicoGrid intensities={intensities} selected={stateCode} onSelect={(c) => nav.setSelection({ stateCode: c })} />
          <div className="legend">
            <span><i className="sw sw-lo" /> menor muestra</span>
            <span><i className="sw sw-hi" /> mayor muestra</span>
            <span><i className="sw sw-none" /> sin datos</span>
          </div>
        </Card>

        <Card title={state?.name ?? stateCode} aside={<Badge tone={agg.confidence === 'sin_datos' ? 'neutral' : agg.confidence === 'baja' ? 'warn' : 'ok'}>Confianza: {agg.confidence.replace('_', ' ')}</Badge>}>
          {agg.sampleSize === 0 ? (
            <p className="empty">Sin datos autorizados para esta entidad en el periodo. No se muestran señales inventadas.</p>
          ) : (
            <>
              <div className="stats-row">
                <Stat label="Muestra" value={agg.sampleSize} hint="señales" />
                <Stat label="Creadores" value={agg.creators} />
                <Stat label="Ventas" value={<span className="stat-small">{agg.salesLabel}</span>} />
              </div>
              <div className="levels">
                {LEVELS.map((l) => (
                  <div key={l} className={`level level-${l}`}>
                    <span>{LEVEL_LABEL[l]}</span>
                    <b>{agg.counts[l]}</b>
                  </div>
                ))}
              </div>
              <p className="fine">
                Vistas y likes no cuentan como compra. "Compra confirmada" solo proviene de ventas propias o fuentes autorizadas.
                {agg.sampleSize < 30 && ' Muestra pequeña: no representa a toda la entidad.'}
              </p>
            </>
          )}
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Ranking de productos por intención">
          {ranking.length === 0 ? (
            <p className="empty">Sin productos con señales en esta entidad.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Producto</th><th>Promoción</th><th>Intención</th><th>Compra conf.</th><th /></tr>
              </thead>
              <tbody>
                {ranking.map(({ p, a }) => (
                  <tr key={p.id}>
                    <td>{p.name}<div className="muted">{p.category}</div></td>
                    <td>{a.counts.promocion}</td>
                    <td><b>{a.counts.intencion}</b></td>
                    <td>{a.counts.compra_confirmada}</td>
                    <td><button className="btn btn-sm" onClick={() => nav.go('producto', { productId: p.id })}>Ficha</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Publicaciones de referencia" aside={<small>Creadores ficticios</small>}>
          {posts.length === 0 ? (
            <p className="empty">Sin publicaciones en el periodo.</p>
          ) : (
            <ul className="posts">
              {posts.map((s) => (
                <li key={s.id}>
                  <b>{s.creatorHandle}</b> · {PRODUCTS.find((p) => p.id === s.productId)?.name}
                  <div className="muted">Publicado {s.publishedAt} · capturado {s.capturedAt} · {s.postRef}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Clasificador de intención en comentarios públicos" aside={<Badge tone="ok">MOTOR LOCAL</Badge>}>
        <div className="classifier">
          <input
            placeholder="Escribe un comentario, p. ej. ¿hacen envíos a Monterrey?"
            value={comment}
            maxLength={280}
            onChange={(e) => setComment(e.target.value)}
            aria-label="Comentario a clasificar"
          />
          {verdict !== undefined && (
            <Badge tone={verdict === null ? 'neutral' : verdict === 'intencion' ? 'info' : 'warn'}>
              {verdict === null ? 'Sin señal comercial' : LEVEL_LABEL[verdict]}
            </Badge>
          )}
        </div>
        <div className="chips">
          {DEMO_COMMENTS.map((c) => {
            const v = classifyComment(c);
            return (
              <button key={c} className="chip" onClick={() => setComment(c)}>
                {c} <em>{v === null ? '—' : v === 'intencion' ? 'intención' : 'compra reportada'}</em>
              </button>
            );
          })}
        </div>
      </Card>
    </>
  );
}
