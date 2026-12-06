import { useMemo, useRef, useState } from 'react';
import type { Nav } from '../App';
import { DagView } from '../components/DagView';
import { Badge, Card, PageHead, Stat, mxn, pct } from '../components/ui';
import { PRODUCTS, SUPPLIERS } from '../data/demo';
import { runDag, type RunReport, type TaskEvent, type TaskStatus } from '../lib/dag';
import { ACTION_LABEL } from '../lib/decisionPolicy';
import { MX_STATES } from '../lib/geo';
import { buildSwarm, DEFAULT_SWARM_CONFIG, type Dossier } from '../lib/swarm';

const CONCURRENCY = 4;
const BUDGET = 40;
const ACTION_TONE = { BUY_NOW: 'ok', NEGOTIATE: 'info', WAIT: 'warn', CHANGE_SUPPLIER: 'warn', CHANGE_QUANTITY: 'warn', DO_NOT_BUY: 'bad' } as const;

export function ControlRoom({ nav }: { nav: Nav }) {
  const { productId, stateCode } = nav.selection;
  const product = PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0];
  const cfg = { ...DEFAULT_SWARM_CONFIG, stateCode };
  const tasks = useMemo(() => buildSwarm(product, cfg), [product.id, stateCode]); // eslint-disable-line react-hooks/exhaustive-deps
  const [status, setStatus] = useState<Record<string, TaskStatus>>({});
  const [log, setLog] = useState<TaskEvent[]>([]);
  const [report, setReport] = useState<RunReport | null>(null);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [approval, setApproval] = useState<'none' | 'approved' | 'rejected'>('none');
  const runId = useRef(0);

  const reset = () => {
    runId.current += 1;
    setStatus({});
    setLog([]);
    setReport(null);
    setApproval('none');
    setRunning(false);
  };

  const run = async () => {
    reset();
    const id = runId.current;
    setRunning(true);
    const r = await runDag(tasks, {
      concurrency: CONCURRENCY,
      budget: BUDGET,
      onEvent: (e) => {
        if (runId.current !== id) return;
        setStatus((s) => ({ ...s, [e.taskId]: e.status }));
        if (e.status !== 'waiting') setLog((l) => [e, ...l].slice(0, 60));
      },
    });
    if (runId.current !== id) return;
    setReport(r);
    setRunning(false);
  };

  const dossier = report?.results.dossier?.status === 'completed' ? (report.results.dossier.value as Dossier) : null;
  const sel = tasks.find((t) => t.id === selected);
  const selResult = selected ? report?.results[selected] : undefined;
  const t0 = log.length ? Math.min(...log.map((e) => e.at)) : 0;

  return (
    <>
      <PageHead
        title="Transaction Control Room"
        subtitle="El meta-orquestador despliega un enjambre según dependencias reales. Cada nodo ejecuta un motor determinista; la latencia es simulada."
        badges={<><Badge tone="sim">Latencia SIMULADA</Badge><Badge tone="ok">Cálculos reales</Badge></>}
      />
      <div className="filters">
        <label>
          Producto
          <select value={productId} onChange={(e) => { nav.setSelection({ productId: e.target.value }); reset(); }}>
            {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label>
          Estado destino
          <select value={stateCode} onChange={(e) => { nav.setSelection({ stateCode: e.target.value }); reset(); }}>
            {MX_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
        <button className="btn btn-primary" onClick={run} disabled={running}>{running ? 'Ejecutando…' : 'Ejecutar enjambre'}</button>
        <span className="muted">{tasks.length} tareas · {tasks.filter((t) => t.id.startsWith('identity:')).length} subagentes efímeros · concurrencia {CONCURRENCY} · presupuesto {BUDGET} u</span>
      </div>

      <Card title="Swarm Orchestrator · DAG" aside={<div className="legend-states">{(['waiting', 'running', 'verifying', 'blocked', 'completed', 'failed'] as const).map((s) => <span key={s} className={`ls ls-${s}`}>{s}</span>)}</div>}>
        <DagView tasks={tasks} status={status} selected={selected} onSelect={setSelected} />
      </Card>

      <div className="grid-2">
        <Card title="Ficha de tarea">
          {!sel ? (
            <p className="empty">Selecciona un nodo del DAG.</p>
          ) : (
            <dl className="kv">
              <dt>Agente</dt><dd>{sel.agent}</dd>
              <dt>Tarea</dt><dd>{sel.label}</dd>
              <dt>Tipo</dt><dd>{sel.kind}</dd>
              <dt>Depende de</dt><dd>{sel.deps.join(', ') || '—'}</dd>
              <dt>Límites</dt><dd>timeout {sel.timeoutMs} ms · {sel.maxRetries} reintento · costo {sel.cost} u</dd>
              <dt>Estado</dt><dd>{status[sel.id] ?? 'waiting'}</dd>
              {selResult?.startedAt !== undefined && <><dt>Latencia</dt><dd>{(selResult.endedAt ?? 0) - selResult.startedAt} ms · intentos {selResult.attempts}</dd></>}
              {selResult?.reason && <><dt>Motivo</dt><dd>{selResult.reason}</dd></>}
            </dl>
          )}
        </Card>
        <Card title="Métricas de la transacción">
          {!report ? (
            <p className="empty">Ejecuta el enjambre para medir.</p>
          ) : (
            <div className="stats-row wrap">
              <Stat label="Latencia total" value={`${report.wallMs} ms`} />
              <Stat label="Paralelismo" value={`${report.parallelism.toFixed(2)}×`} hint={`máx ${report.maxConcurrent} simultáneas`} />
              <Stat label="Costo" value={`${report.spent} u`} hint={`de ${BUDGET}`} />
              <Stat label="Reintentos" value={report.retries} />
              <Stat label="Bloqueos/fallos" value={Object.values(report.results).filter((r) => r.status !== 'completed').length} />
            </div>
          )}
          <ol className="log">
            {log.map((e, i) => (
              <li key={`${e.taskId}-${e.status}-${i}`}><span className={`ls ls-${e.status}`}>{e.status}</span> {e.taskId} <small>+{e.at - t0} ms</small></li>
            ))}
          </ol>
        </Card>
      </div>

      {dossier && <Decision dossier={dossier} approval={approval} setApproval={setApproval} />}
    </>
  );
}

function Decision({ dossier, approval, setApproval }: { dossier: Dossier; approval: string; setApproval: (a: 'approved' | 'rejected') => void }) {
  const d = dossier.decision;
  const opt = dossier.optimization;
  const supplierName = (id: string) => SUPPLIERS.find((s) => s.id === id)?.name ?? id;
  const paretoIds = new Set(opt.pareto.map((p) => p.id));
  return (
    <>
      <Card title="Decisión BUY / WAIT / NEGOTIATE" aside={<small>Política {d.policyVersion} · confianza {d.confidence}</small>} className="decision">
        <div className="decision-head">
          <Badge tone={ACTION_TONE[d.action]}>{ACTION_LABEL[d.action]}</Badge>
          <p className="decision-reason">{d.mainReason}</p>
        </div>
        <div className="grid-3">
          <div>
            <h4>Razones</h4>
            <ul className="plain">{d.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
          <div>
            <h4>Datos faltantes</h4>
            <ul className="plain">{d.missingData.length ? d.missingData.map((r) => <li key={r}>{r}</li>) : <li>Ninguno crítico</li>}</ul>
          </div>
          <div>
            <h4>Cambiaría si…</h4>
            <ul className="plain">{d.flipConditions.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
        </div>
        <div className="stats-row wrap">
          <Stat label="Costo unitario esperado" value={dossier.margin ? mxn(dossier.margin.costPerUnit.p50, true) : '—'} hint={dossier.margin ? `rango p5–p95 ${mxn(dossier.margin.costPerUnit.p5)}–${mxn(dossier.margin.costPerUnit.p95)}` : 'sin plan factible'} />
          <Stat label="Margen esperado" value={dossier.margin ? pct(dossier.margin.marginPct.p50) : '—'} hint={dossier.margin ? `p5 ${pct(dossier.margin.marginPct.p5)}` : undefined} />
          <Stat label="Margen bajo estrés" value={dossier.stress ? pct(dossier.stress.marginP50Pct) : '—'} hint="TC +8%, flete +30%" />
          <Stat label="Señales en estado" value={dossier.signals.sampleSize} hint={dossier.signals.salesLabel} />
        </div>
        <div className="approval">
          {approval === 'none' ? (
            <>
              <button className="btn btn-primary" onClick={() => setApproval('approved')} disabled={d.action !== 'BUY_NOW' && d.action !== 'NEGOTIATE'}>
                {d.action === 'NEGOTIATE' ? 'Aprobar borrador de negociación' : 'Aprobar recomendación'}
              </button>
              <button className="btn" onClick={() => setApproval('rejected')}>Rechazar</button>
              <span className="muted">La aprobación se registra solo en esta sesión. No se envía ninguna orden: integración de compra REQUIERE INTEGRACIÓN.</span>
            </>
          ) : (
            <Badge tone={approval === 'approved' ? 'ok' : 'neutral'}>{approval === 'approved' ? 'Aprobado por humano (sesión local)' : 'Rechazado por humano'}</Badge>
          )}
        </div>
      </Card>

      <Card title="Alternativas comparadas" aside={<small>{opt.explanation}</small>}>
        <table className="table">
          <thead>
            <tr><th>Plan</th><th>Proveedor</th><th>Ruta</th><th>MXN/u</th><th>Días</th><th>Riesgo</th><th>Objetivo/u</th><th>Estado</th></tr>
          </thead>
          <tbody>
            {opt.evaluated.map((a) => (
              <tr key={a.id} className={opt.recommended?.id === a.id ? 'row-win' : ''}>
                <td className="nowrap"><b>{a.id}</b>{paretoIds.has(a.id) && <div><Badge tone="info">Pareto</Badge></div>}</td>
                <td>{supplierName(a.supplierId)}</td>
                <td>{a.route}</td>
                <td className="num">{mxn(a.unitCostMXN, true)}</td>
                <td className="num">{a.leadTimeDays}±{a.leadTimeStdDays}</td>
                <td className="num">{pct(a.failureRisk * 100)}</td>
                <td className="num">{mxn(a.objective / a.units, true)}</td>
                <td>{a.feasible ? <Badge tone="ok">Factible</Badge> : <span className="muted">{a.violations.join(' · ')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="picks">
          {Object.entries(opt.picks).map(([k, v]) => v && <span key={k}><b>{k.replace('_', ' ')}:</b> {v.id}</span>)}
        </div>
      </Card>

      <Card title="Expediente · fuentes">
        <ul className="plain">{dossier.sources.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="fine">Generado {dossier.generatedAt} para {dossier.stateCode}. Toda compra real requiere autorización explícita del cliente.</p>
      </Card>
    </>
  );
}
