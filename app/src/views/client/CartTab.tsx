import { useState } from 'react';
import { itemById } from '../../data/catalog';
import { priceCart, type CartLine } from '../../lib/pricing';
import { mxn } from '../../components/ui';
import { ProductVisual } from './ProductVisual';
import { TODAY } from './today';

interface Props {
  readonly cart: readonly CartLine[];
  readonly onQty: (id: string, qty: number) => void;
  readonly onRemove: (id: string) => void;
  readonly onOpen: (id: string) => void;
  readonly onBrowse: () => void;
  readonly onPlaced: () => void;
}

function orderId(cart: readonly CartLine[]): string {
  const n = cart.reduce((a, l) => (a * 31 + l.qty + l.productId.length * 7) % 9000, 17) + 1000;
  return `PMX-${TODAY.replace(/-/g, '').slice(2)}-${n}`;
}

export function CartTab({ cart, onQty, onRemove, onOpen, onBrowse, onPlaced }: Props) {
  const [placed, setPlaced] = useState<string | null>(null);
  const priced = priceCart(cart, itemById);

  if (placed) {
    return (
      <div className="order-ok">
        <div className="ok-mark" aria-hidden="true">✓</div>
        <h2>Pedido enviado</h2>
        <p className="order-id">{placed}</p>
        <ol className="timeline">
          <li className="is-done">Pedido recibido</li>
          <li className="is-live">Kiilonova Core cotiza con 3 fábricas verificadas</li>
          <li>Confirmas precio final y fecha de entrega</li>
          <li>Pagas con anticipo protegido</li>
          <li>Seguimiento hasta tu almacén</li>
        </ol>
        <p className="muted-sm">No se cobra nada hasta que apruebes la cotización final.</p>
        <button className="btn-ghost" onClick={() => setPlaced(null)}>Volver al carrito</button>
      </div>
    );
  }

  if (priced.lines.length === 0) {
    return (
      <div className="empty">
        <b>Tu carrito está vacío</b>
        <p>Agrega productos en tendencia y te decimos cuánto cuestan puestos en México.</p>
        <button className="btn-primary" onClick={onBrowse}>Explorar productos</button>
      </div>
    );
  }

  return (
    <div className="cart">
      <h2 className="tab-title">Carrito</h2>
      <ul className="cart-lines">
        {priced.lines.map((l) => {
          const item = itemById(l.productId);
          if (!item) return null;
          const step = item.moq >= 200 ? 100 : 50;
          return (
            <li key={l.productId} className="cart-line">
              <button className="cart-thumb" onClick={() => onOpen(item.id)} aria-label={`Ver ${item.name}`}>
                <ProductVisual item={item} />
              </button>
              <div className="cart-info">
                <b>{item.name}</b>
                <small>{mxn(item.unitPriceMXN, true)}/pza · mínimo {item.moq}</small>
                <div className="cart-qty">
                  <button onClick={() => onQty(item.id, Math.max(item.moq, l.qty - step))} disabled={l.qty <= item.moq} aria-label="Menos">−</button>
                  <span>{l.qty.toLocaleString('es-MX')}</span>
                  <button onClick={() => onQty(item.id, l.qty + step)} aria-label="Más">+</button>
                  <button className="link-btn" onClick={() => onRemove(item.id)}>Quitar</button>
                </div>
                {l.appliedRule && <span className="disc-tag">−{l.discountPct}% aplicado</span>}
                {l.nextTier && (
                  <div className="tier">
                    <div className="tier-bar"><i style={{ width: `${(l.qty / l.nextTier.rule.minQty) * 100}%` }} /></div>
                    <small>
                      Te faltan {l.nextTier.missingQty.toLocaleString('es-MX')} pzs para {l.nextTier.rule.discountPct}% de descuento
                    </small>
                    <button className="link-btn" onClick={() => onQty(item.id, l.nextTier!.rule.minQty)}>
                      Completar {l.nextTier.rule.minQty.toLocaleString('es-MX')}
                    </button>
                  </div>
                )}
              </div>
              <div className="cart-total">
                {l.discountMXN > 0 && <s>{mxn(l.subtotalMXN)}</s>}
                <b>{mxn(l.totalMXN)}</b>
              </div>
            </li>
          );
        })}
      </ul>
      <dl className="totals">
        <div><dt>Subtotal ({priced.units.toLocaleString('es-MX')} pzs)</dt><dd>{mxn(priced.subtotalMXN, true)}</dd></div>
        {priced.discountMXN > 0 && <div className="is-disc"><dt>Descuento por volumen</dt><dd>−{mxn(priced.discountMXN, true)}</dd></div>}
        <div><dt>IVA 16%</dt><dd>{mxn(priced.ivaMXN, true)}</dd></div>
        <div className="grand"><dt>Total</dt><dd>{mxn(priced.totalMXN, true)}</dd></div>
      </dl>
      <p className="muted-sm">Precios puestos en tu almacén: incluyen flete internacional, aranceles y despacho aduanal.</p>
      <button
        className="checkout"
        onClick={() => {
          setPlaced(orderId(cart));
          onPlaced();
        }}
      >
        Enviar pedido para cotización final
      </button>
    </div>
  );
}
