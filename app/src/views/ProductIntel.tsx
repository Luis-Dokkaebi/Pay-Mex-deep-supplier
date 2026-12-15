import { useState } from 'react';
import type { Nav } from '../App';
import { Badge, Card, Meter, PageHead, Stat, mxn, pct } from '../components/ui';
import { DEFAULT_UNITS, PRODUCTS, ROUTES, SUPPLIERS, alternativesFor, buildLandedInput, isVerified, quoteExpiresInDays } from '../data/demo';
import { computeLandedCost, simulateMargin } from '../lib/landedCost';
import { scoreOpportunity } from '../lib/opportunityScore';
import { optimize } from '../lib/optimizer';
import { DEFAULT_SWARM_CONFIG } from '../lib/swarm';

const STATUS_TONE = { confirmado: 'ok', estimado: 'info', desconocido: 'bad' } as const;

export function ProductIntel({ nav }: { nav: Nav }) {
  const product = PRODUCTS.find((p) => p.id === nav.selection.productId) ?? PRODUCTS[0];
  const [units, setUnits] = useState(DEFAULT_UNITS);
  const opt = optimize(alternativesFor(product, units), DEFAULT_SWARM_CONFIG.constraints);
  const fallback = opt.evaluated.reduce((a, b) => (a.unitCostMXN <= b.unitCostMXN ? a : b));
  const plan = opt.recommended ?? fallback;
  const supplier = SUPPLIERS.find((s) => s.id === plan.supplierId) ?? SUPPLIERS[0];
  const route = ROUTES.find((r) => r.label === plan.route) ?? ROUTES[0];
  const input = buildLandedInput(product, supplier, route, units);
  const landed = computeLandedCost(input);
  const mc = simulateMargin(input, product.sellPriceMXN, DEFAULT_SWARM_CONFIG.marginFloorPct);
  const score = scoreOpportunity(product.score, product.penalties);

  return (
    <>
      <PageHead
        title="Product Intelligence"
        subtitle="Ficha de producto, proveedores, costo puesto en México y margen por escenarios."
        badges={<Badge tone="sim">SIMULACIÓN</Badge>}
      />
      <div className="filters">
        <label>
          Producto
          <select value={product.id} onChange={(e) => nav.setSelection({ productId: e.target.value })}>
            {PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label>
          Unidades
          <input type="number" min={50} max={5000} step={50} value={units} onChange={(e) => setUnits(Math.max(50, Math.min(5000, Number(e.target.value) || 50)))} />
        </label>
        <button className="btn btn-primary" onClick={() => nav.go('control', { productId: product.id })}>Evaluar compra</button>
      </div>

      <div className="grid-2">
        <Card title={product.name} aside={<Badge>{product.category}</Badge>}>
          <div className="score-head">
            <div className="score-num">{score.score}</div>
            <div>
              <b>Product Opportunity Score</b>
              <div className="muted">{score.label} · cobertura {Math.round(score.coverage * 100)}% · probabilidad calibrada: no disponible</div>
            </div>
          </div>
          <table className="table compact">
            <tbody>
              {score.contributions.map((c) => (
                <tr key={c.key}>
                  <td>{c.label}</td>
                  <td className="w-40">{c.value === null ? <Badge tone="bad">Sin dato</Badge> : <Meter value={c.value * 100} label={c.label} />}</td>
                  <td className="num">{c.points.toFixed(1)}</td>
                </tr>
              ))}
              {score.penalties.map((p) => (
                <tr key={p.key} className="penalty">
                  <td>Penalización: {p.label}</td>
                  <td />
                  <td className="num">−{p.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fine">Variantes: {product.variants.join(', ')} · Tendencia {pct(product.trend.growth * 100, 0)} · persistencia {product.trend.persistenceWeeks} semanas.</p>
        </Card>

        <Card title="Costo puesto en México" aside={<small>{opt.recommended ? 'Plan recomendado' : 'Sin plan factible: se muestra el más barato'} · {plan.id}</small>}>
          <div className="stats-row">
            <Stat label="Total" value={mxn(landed.totalMXN)} />
            <Stat label="Por unidad" value={mxn(landed.perUnitMXN, true)} />
            <Stat label="Margen p50" value={pct(mc.marginPct.p50)} hint={`p5 ${pct(mc.marginPct.p5)} · p95 ${pct(mc.marginPct.p95)}`} />
          </div>
          <table className="table compact">
            <tbody>
              {landed.lines.map((l) => (
                <tr key={l.key}>
                  <td>{l.label}<div className="muted">{l.basis}</div></td>
                  <td><Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge></td>
                  <td className="num">{mxn(l.amountMXN)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {landed.unknownCritical.length > 0 && <p className="alert">Componentes críticos desconocidos: {landed.unknownCritical.join(', ')}. La política no recomendará comprar.</p>}
          <p className="fine">
            {landed.taxProfile.note} Monte Carlo: {mc.iterations} escenarios, semilla {mc.seed}. Probabilidad de quedar bajo el umbral de {DEFAULT_SWARM_CONFIG.marginFloorPct}%: {pct(mc.probLossOrBelowFloor * 100)} (frecuencia simulada, no calibrada).
          </p>
        </Card>
      </div>

      <Card title="Expediente de proveedores" aside={<small>Nunca "verificado" sin evidencia y método</small>}>
        <table className="table">
          <thead>
            <tr><th>Proveedor</th><th>Tipo</th><th>Verificación</th><th>MOQ</th><th>Defectos</th><th>Pago</th><th>Cotización</th></tr>
          </thead>
          <tbody>
            {SUPPLIERS.filter((s) => s.products.includes(product.id)).map((s) => (
              <tr key={s.id}>
                <td><b>{s.name}</b><div className="muted">{s.city}</div></td>
                <td>{s.kind}</td>
                <td>
                  {isVerified(s) ? <Badge tone="ok">Verificado (ejemplo)</Badge> : <Badge tone="bad">No verificado</Badge>}
                  <div className="muted">{s.verificationMethod ?? 'Sin método ni evidencia'}</div>
                </td>
                <td>{s.moq}</td>
                <td>{pct(s.defectRate * 100)}</td>
                <td>{s.paymentTerms}</td>
                <td>{s.quotedAt}<div className="muted">vence en {quoteExpiresInDays(s)} días</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
