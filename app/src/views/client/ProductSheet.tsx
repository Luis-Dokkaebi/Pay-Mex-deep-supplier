import { useMemo, useState, type MouseEvent } from 'react';
import { hashtagLinks, marginPct, similarTo, type CatalogItem } from '../../data/catalog';
import { stateByCode } from '../../lib/geo';
import { forecastCost, DRIVERS } from '../../lib/forecast';
import { priceLine, VOLUME_RULES } from '../../lib/pricing';
import { mxn } from '../../components/ui';
import { ProductVisual } from './ProductVisual';
import { ForecastChart, shortDate } from './ForecastChart';
import { SocialIcon } from './icons';
import { TODAY } from './today';

interface Props {
  readonly item: CatalogItem;
  readonly isSaved: boolean;
  readonly cartQty: number | null;
  readonly onClose: () => void;
  readonly onOpen: (id: string) => void;
  readonly onSave: (id: string, from: HTMLElement) => void;
  readonly onAdd: (id: string, qty: number, from: HTMLElement) => void;
  readonly onSource: (id: string, qty: number) => void;
}

function stepFor(item: CatalogItem): number {
  return item.moq >= 200 ? 100 : 50;
}

export function ProductSheet({ item, isSaved, cartQty, onClose, onOpen, onSave, onAdd, onSource }: Props) {
  const [qty, setQty] = useState(cartQty ?? (item.category === 'Playeras' ? 1000 : item.moq));
  const line = priceLine(item, qty);
  const similar = similarTo(item);
  const rule = VOLUME_RULES.find((r) => r.category === item.category);
  const forecast = useMemo(
    () => forecastCost({ baseUnitMXN: item.unitPriceMXN, startIso: TODAY, weeks: 14, fxWeeklyVol: 0.012, seed: item.id.length * 97 }),
    [item],
  );
  const cnyDriver = DRIVERS.find((d) => d.id === 'cny-2027');
  const step = stepFor(item);
  const add = (e: MouseEvent<HTMLButtonElement>) => onAdd(item.id, line.qty, e.currentTarget);

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={item.name}>
      <header className="sheet-bar floating">
        <button className="icon-btn glass" onClick={onClose} aria-label="Volver">‹</button>
        <button className={`icon-btn glass ${isSaved ? 'is-on' : ''}`} onClick={(e) => onSave(item.id, e.currentTarget)} aria-pressed={isSaved} aria-label={isSaved ? 'Quitar de guardados' : 'Guardar'}>
          {isSaved ? '♥' : '♡'}
        </button>
      </header>
      <div className="sheet-body no-pad">
        <div className="detail-hero"><ProductVisual item={item} /></div>
        <div className="detail">
          <div className="detail-kicker">
            <span>{item.category}</span>
            <span className={item.trend.growthPct >= 0 ? 'trend-up' : 'trend-down'}>
              {item.trend.growthPct >= 0 ? '▲' : '▼'} {Math.abs(item.trend.growthPct)}% · {item.trend.weeks} sem
            </span>
          </div>
          <h2 className="detail-name">{item.name}</h2>
          <p className="detail-blurb">{item.blurb}</p>

          <div className="price-row">
            <div>
              <b className="price">{mxn(item.unitPriceMXN, true)}</b><small> /pieza puesta en México</small>
            </div>
            <div className="retail">
              Precio de venta sugerido {mxn(item.retailMXN)} · <b>margen {Math.round(marginPct(item))}%</b>
            </div>
          </div>

          {rule && (
            <div className={`promo ${line.discountPct > 0 ? 'is-on' : ''}`}>
              <b>{rule.label}</b>
              <span>{line.discountPct > 0 ? `Aplicado: ahorras ${mxn(line.discountMXN)}` : `Te faltan ${line.nextTier?.missingQty.toLocaleString('es-MX')} pzs`}</span>
            </div>
          )}

          <section className="block">
            <h3>Tendencia en redes</h3>
            <p className="muted-sm">Pico estimado: <b>{item.trend.peak}</b>. Más fuerte en {item.topStates.map((c) => stateByCode(c)?.name ?? c).join(', ')}.</p>
            <ul className="tags">
              {item.hashtags.map((t) => (
                <li key={t}>
                  <span>#{t}</span>
                  <div className="net-links">
                    {hashtagLinks(t).map((l) => (
                      <a key={l.network} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver #${t} en ${l.network}`} className={`net net-${l.network.toLowerCase()}`}>
                        <SocialIcon network={l.network} />
                      </a>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="block">
            <h3>¿Cuándo conviene comprar?</h3>
            <ForecastChart forecast={forecast} />
            <p className="muted-sm">
              Mejor semana para cerrar: <b>{shortDate(forecast.bestWeek.weekIso)}</b> ({mxn(forecast.bestWeek.p50, true)}/pza).
              {cnyDriver && <> {cnyDriver.label.split(':')[0]}: el costo sube hasta {Math.round(forecast.savingVsWorstPct)}% en la peor semana.</>}
            </p>
          </section>

          <button className="source-cta" onClick={() => onSource(item.id, line.qty)}>
            <span className="kn-dot" aria-hidden="true" />
            <span>
              <b>Buscar fábricas en 8 países</b>
              <small>Kiilonova Core compara costo puesto, aranceles y riesgo</small>
            </span>
            <span aria-hidden="true">›</span>
          </button>

          <section className="block">
            <h3>Especificaciones</h3>
            <ul className="specs">{item.specs.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="muted-sm">Pedido mínimo {item.moq.toLocaleString('es-MX')} pzs · entrega estimada 35–50 días.</p>
          </section>

          <section className="block">
            <h3>Similares en tendencia</h3>
            <div className="hscroll">
              {similar.map((s) => (
                <button key={s.id} className="mini" onClick={() => onOpen(s.id)}>
                  <ProductVisual item={s} />
                  <span className="mini-name">{s.name}</span>
                  <span className="mini-meta">{mxn(s.unitPriceMXN, true)} · <em className={s.trend.growthPct >= 0 ? 'trend-up' : 'trend-down'}>{s.trend.growthPct >= 0 ? '▲' : '▼'}{Math.abs(s.trend.growthPct)}%</em></span>
                  <span className="mini-tag">#{s.hashtags[0]}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
      <footer className="buybar">
        <div className="stepper" role="group" aria-label="Cantidad">
          <button onClick={() => setQty((q) => Math.max(item.moq, q - step))} aria-label="Menos" disabled={line.qty <= item.moq}>−</button>
          <input
            inputMode="numeric"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value.replace(/\D/g, '')) || 0)}
            onBlur={() => setQty(line.qty)}
            aria-label="Piezas"
          />
          <button onClick={() => setQty((q) => q + step)} aria-label="Más">+</button>
        </div>
        <button className="add-btn" onClick={add}>
          <span>{cartQty ? 'Actualizar' : 'Agregar'}</span>
          <b>{mxn(line.totalMXN)}</b>
        </button>
      </footer>
    </div>
  );
}
