import { useEffect, useMemo, useState } from 'react';
import type { CatalogItem } from '../../data/catalog';
import { COUNTRIES, rankQuotes } from '../../lib/sourcing';
import { mxn } from '../../components/ui';

interface Props {
  readonly item: CatalogItem;
  readonly units: number;
  readonly onClose: () => void;
}

const STEP_MS = 420;

function swarmLog(item: CatalogItem, countries: number): readonly string[] {
  return [
    `Kiilonova Core recibe la tarea: ${item.name.toLowerCase()}`,
    `Planner divide la búsqueda en ${countries} países y lanza ${countries * 3} subagentes`,
    `Discovery ×${countries}: rastreando clústeres de fabricación`,
    `Identity ×${countries}: licencias, antigüedad y auditorías de cada fábrica`,
    'Customs: arancel por tratado comercial y fracción arancelaria',
    'Logistics: rutas a Manzanillo y Veracruz con transbordos',
    'FX: tipo de cambio USD/MXN en rango 17.60–19.60',
    'Monte Carlo: 2,000 escenarios de costo puesto',
    'Verifier: cálculos recomputados y consistentes ✓',
  ];
}

export function SourcingSheet({ item, units, onClose }: Props) {
  const ranked = useMemo(() => rankQuotes(item, units), [item, units]);
  const countries = COUNTRIES.filter((c) => c.priceIndex[item.category] !== undefined).length;
  const log = swarmLog(item, countries);
  const [step, setStep] = useState(0);
  const done = step >= log.length;

  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => window.clearTimeout(id);
  }, [step, done]);

  const cheapest = ranked.reduce((m, r) => (r.perUnitMXN < m.perUnitMXN ? r : m), ranked[0]);
  const china = ranked.find((r) => r.quote.country.code === 'CN');

  return (
    <div className="sheet sheet-top" role="dialog" aria-modal="true" aria-label="Búsqueda global de proveedores">
      <header className="sheet-bar">
        <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        <div className="sheet-title">
          <b>Búsqueda global</b>
          <small>{units.toLocaleString('es-MX')} pzs · {item.name}</small>
        </div>
        <span className="kn-chip">Kiilonova</span>
      </header>
      <div className="sheet-body">
        <ol className="swarm-log" aria-live="polite">
          {log.slice(0, step).map((l, i) => (
            <li key={l} className={i === step - 1 && !done ? 'is-live' : ''}>{l}</li>
          ))}
          {!done && <li className="is-pending"><span className="dots" aria-hidden="true" /> trabajando</li>}
        </ol>

        {done && (
          <>
            {china && cheapest && cheapest.quote.country.code !== 'CN' && (
              <div className="insight">
                <b>{cheapest.quote.country.flag} {cheapest.quote.country.name}</b> sale {Math.round((1 - cheapest.perUnitMXN / china.perUnitMXN) * 100)}% más barato
                puesto en México que China para este pedido.
              </div>
            )}
            <ul className="quotes">
              {ranked.map((r, i) => (
                <li key={r.quote.id} className={i === 0 ? 'quote is-best' : 'quote'}>
                  <div className="quote-head">
                    <span className="flag" aria-hidden="true">{r.quote.country.flag}</span>
                    <div>
                      <b>{r.quote.country.name}</b>
                      <small>{r.quote.supplierLabel} · {r.quote.verification}</small>
                    </div>
                    {i === 0 && <span className="best-tag">Recomendado</span>}
                    {r.quote.country.frontier && i !== 0 && <span className="frontier-tag">Mercado frontera</span>}
                  </div>
                  <div className="quote-nums">
                    <span><small>Puesto en MX</small><b>{mxn(r.perUnitMXN, true)}</b></span>
                    <span><small>Entrega</small><b>{r.leadDays} días</b></span>
                    <span><small>Arancel</small><b>{Math.round(r.tariffRate.mode * 100)}%</b></span>
                    <span><small>Riesgo</small><b>{Math.round(r.quote.country.risk * 100)}</b></span>
                  </div>
                  <p className="quote-note">{r.tariffBasis}</p>
                  {r.flags.length > 0 && <p className="quote-flags">{r.flags.join(' · ')}</p>}
                </li>
              ))}
            </ul>
            <p className="fine">
              Costo puesto por pieza: producto, flete, seguro, arancel, DTA, IVA de importación, agente aduanal, almacenaje, última milla y
              5% de contingencia. Ranking ajustado por riesgo país y verificación. Cotizaciones de ejemplo en esta demo.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
