import { useState } from 'react';
import type { Nav } from '../App';
import { Badge, PageHead, mxn } from '../components/ui';
import { DEMO_SIGNALS, PRODUCTS, alternativesFor } from '../data/demo';
import { MX_STATES, approximateState, stateByCode } from '../lib/geo';
import { scoreOpportunity } from '../lib/opportunityScore';
import { optimize } from '../lib/optimizer';
import { aggregateByState } from '../lib/signals';
import { DEFAULT_SWARM_CONFIG } from '../lib/swarm';
import { BrandMark } from './BrandMark';

type GeoState = 'idle' | 'consent' | 'locating' | 'suggested' | 'denied' | 'outside';

function recommendationsFor(stateCode: string) {
  return PRODUCTS.map((p) => {
    const agg = aggregateByState(DEMO_SIGNALS.filter((s) => s.productId === p.id), stateCode);
    const score = scoreOpportunity(p.score, p.penalties);
    const opt = optimize(alternativesFor(p), DEFAULT_SWARM_CONFIG.constraints);
    const warnings = [
      ...(p.tariff.status === 'desconocido' ? ['Arancel sin confirmar'] : []),
      ...(p.regulatoryUncertain ? ['Regulación por validar'] : []),
      ...(agg.sampleSize < 30 ? ['Muestra pequeña en tu estado'] : []),
      ...(!opt.recommended ? ['Sin proveedor que cumpla restricciones'] : []),
    ];
    return { p, agg, score, plan: opt.recommended, warnings };
  })
    .filter((r) => r.agg.sampleSize > 0)
    .sort((a, b) => b.score.score + b.agg.counts.intencion / 10 - (a.score.score + a.agg.counts.intencion / 10));
}

export function MobileUser({ nav }: { nav: Nav }) {
  const [stateCode, setStateCode] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoState>('idle');
  const [suggested, setSuggested] = useState<string | null>(null);
  const [saved, setSaved] = useState<readonly string[]>([]);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo('denied');
      return;
    }
    setGeo('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Las coordenadas se usan solo aquí, en memoria, y se descartan: no se guardan en estado.
        const hit = approximateState(pos.coords.latitude, pos.coords.longitude);
        if (!hit) {
          setGeo('outside');
          return;
        }
        setSuggested(hit.state.code);
        setGeo('suggested');
      },
      () => setGeo('denied'),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  };

  const recs = stateCode ? recommendationsFor(stateCode) : [];
  const toggleSave = (id: string) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <>
      <PageHead
        title="Ver como usuario de Pay Mex"
        subtitle="Vista móvil. La ubicación se pide con permiso, se reduce a nivel estado y no se almacena."
        badges={<Badge tone="sim">SIMULACIÓN</Badge>}
      />
      <div className="phone-wrap">
        <div className="phone" role="region" aria-label="Simulación de app móvil">
          <div className="phone-notch" />
          <div className="phone-body">
            <header className="m-head">
              <span className="brand-mark sm"><BrandMark /></span>
              <div>
                <b>Oportunidades cerca de ti</b>
                <small>{stateCode ? stateByCode(stateCode)?.name : 'Elige tu estado'}</small>
              </div>
            </header>

            {!stateCode && (
              <section className="m-card">
                <h4>¿Dónde vendes?</h4>
                <label className="m-field">
                  Estado
                  <select defaultValue="" onChange={(e) => e.target.value && setStateCode(e.target.value)}>
                    <option value="" disabled>Selecciona…</option>
                    {MX_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                  </select>
                </label>
                {geo === 'idle' && <button className="btn btn-block" onClick={() => setGeo('consent')}>Usar mi ubicación aproximada</button>}
                {geo === 'consent' && (
                  <div className="consent">
                    <p>Pay Mex usará tu ubicación <b>una sola vez</b> para estimar tu <b>estado</b>. No guardamos coordenadas. Puedes elegir el estado manualmente en su lugar.</p>
                    <div className="row-btns">
                      <button className="btn btn-primary" onClick={locate}>Permitir una vez</button>
                      <button className="btn" onClick={() => setGeo('idle')}>No, gracias</button>
                    </div>
                  </div>
                )}
                {geo === 'locating' && <p className="muted">Ubicando…</p>}
                {geo === 'suggested' && suggested && (
                  <div className="consent">
                    <p>Parece que estás en <b>{stateByCode(suggested)?.name}</b> (aproximado). ¿Es correcto?</p>
                    <div className="row-btns">
                      <button className="btn btn-primary" onClick={() => setStateCode(suggested)}>Sí, usar</button>
                      <button className="btn" onClick={() => setGeo('idle')}>Elegir otro</button>
                    </div>
                  </div>
                )}
                {geo === 'denied' && <p className="muted">Ubicación no disponible o denegada. Elige tu estado arriba.</p>}
                {geo === 'outside' && <p className="muted">No pudimos ubicarte dentro de México. Elige tu estado arriba.</p>}
              </section>
            )}

            {stateCode && (
              <>
                <button className="m-link" onClick={() => { setStateCode(null); setGeo('idle'); }}>Cambiar estado · borrar ubicación</button>
                {recs.length === 0 && (
                  <section className="m-card">
                    <p>Aún no tenemos señales autorizadas para tu estado. Preferimos no mostrar recomendaciones inventadas.</p>
                  </section>
                )}
                {recs.map(({ p, agg, score, plan, warnings }) => (
                  <article key={p.id} className="m-card">
                    <div className="m-row">
                      <h4>{p.name}</h4>
                      <span className="m-score" title="Score heurístico sin calibrar">{score.score}</span>
                    </div>
                    <p className="m-why">
                      Por qué: {agg.counts.intencion} comentarios con intención de compra y {agg.creators} creadores en tu estado; tendencia {p.trend.growth >= 0 ? '+' : ''}{Math.round(p.trend.growth * 100)}% ({p.trend.persistenceWeeks} semanas).
                    </p>
                    <div className="m-facts">
                      <span>Costo puesto est.<b>{plan ? mxn(plan.unitCostMXN) : '—'}/u</b></span>
                      <span>Entrega est.<b>{plan ? `${plan.leadTimeDays}±${plan.leadTimeStdDays} días` : '—'}</b></span>
                      <span>Ventas<b>{agg.salesLabel === 'Ventas confirmadas' ? 'Simuladas' : agg.salesLabel === 'Sin datos' ? 'Sin datos' : 'No verificadas'}</b></span>
                    </div>
                    {warnings.length > 0 && <ul className="m-warn">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
                    <div className="m-actions">
                      <button className="btn btn-sm" onClick={() => nav.go('control', { productId: p.id, stateCode })}>Comparar</button>
                      <button className="btn btn-sm" disabled title="REQUIERE INTEGRACIÓN">Solicitar cotización</button>
                      <button className="btn btn-sm" aria-pressed={saved.includes(p.id)} onClick={() => toggleSave(p.id)}>{saved.includes(p.id) ? 'Guardada' : 'Guardar'}</button>
                    </div>
                  </article>
                ))}
                <p className="m-fine">Datos de ejemplo. "Solicitar cotización" requiere integración con proveedores.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
