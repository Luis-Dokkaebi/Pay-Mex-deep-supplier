import { useState } from 'react';
import { Badge, Card, PageHead, pct } from '../components/ui';
import { DEFAULT_THRESHOLDS, advance, reject, rollback, type Registry, type Stage } from '../lib/governance';

const INITIAL: Registry = {
  championId: 'bwn-heuristic-1.0.0',
  versions: [
    { id: 'bwn-heuristic-1.0.0', description: 'Política heurística actual', stage: 'champion', metrics: { costErrorPct: 9.2, realizedMarginPct: 31, onTimeRate: 0.78, sampleSize: 64 }, history: [{ stage: 'champion', at: '2026-11-01', note: 'Baseline' }] },
    { id: 'bwn-bayes-1.1.0', description: 'Actualización bayesiana de lead time', stage: 'candidate', metrics: { costErrorPct: 7.9, realizedMarginPct: 32.4, onTimeRate: 0.83, sampleSize: 48 }, history: [{ stage: 'candidate', at: '2026-11-20', note: 'Creada' }] },
    { id: 'bwn-bandit-0.3.0', description: 'Contextual bandit (bajo riesgo)', stage: 'candidate', metrics: { costErrorPct: 9.8, realizedMarginPct: 30.1, onTimeRate: 0.8, sampleSize: 12 }, history: [{ stage: 'candidate', at: '2026-11-28', note: 'Creada' }] },
  ],
};

const STAGES: readonly Stage[] = ['candidate', 'backtested', 'shadow', 'canary', 'champion'];
const STAGE_LABEL: Record<Stage, string> = {
  candidate: 'Candidato', backtested: 'Backtest', shadow: 'Shadow', canary: 'Canary', champion: 'Champion', retired: 'Retirado', rejected: 'Rechazado',
};

export function Governance() {
  const [reg, setReg] = useState<Registry>(INITIAL);
  const [message, setMessage] = useState<string>('');
  const [day, setDay] = useState(7);
  const today = () => `2026-12-${String(day).padStart(2, '0')}`;

  const onAdvance = (id: string) => {
    const { registry, gate } = advance(reg, id, today());
    setReg(registry);
    setDay((d) => Math.min(28, d + 1));
    setMessage(gate.pass ? `${id} avanzó de etapa.` : `Gate rechazado para ${id}: ${gate.reasons.join(' ')}`);
  };
  const onRollback = () => {
    try {
      setReg(rollback(reg, today()));
      setMessage('Rollback ejecutado: champion anterior restaurado.');
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : 'Rollback no disponible');
    }
  };

  return (
    <>
      <PageHead
        title="Autoevolución controlada"
        subtitle="Las políticas solo cambian por versiones: backtest temporal → shadow → canary → promoción si supera umbrales. Rollback inmediato."
        badges={<><Badge tone="sim">Métricas de ejemplo</Badge><Badge tone="dev">Entrenamiento: EN DESARROLLO</Badge></>}
      />
      <div className="filters">
        <span className="muted">
          Umbrales: muestra ≥ {DEFAULT_THRESHOLDS.minSampleSize}, error de costo mejora ≥ {Math.abs(DEFAULT_THRESHOLDS.maxCostErrorDelta)} pp, margen y entrega a tiempo no empeoran.
        </span>
        <button className="btn" onClick={onRollback}>Rollback</button>
      </div>
      {message && <p className="alert soft" role="status">{message}</p>}

      <div className="pipeline">
        {STAGES.map((s) => (
          <div key={s} className="pipe-col">
            <h4>{STAGE_LABEL[s]}</h4>
            {reg.versions.filter((v) => v.stage === s).map((v) => (
              <Card key={v.id} className={v.id === reg.championId ? 'champion' : ''}>
                <b>{v.id}</b>
                <p className="muted">{v.description}</p>
                {v.metrics && (
                  <ul className="metric-list">
                    <li>Error costo {pct(v.metrics.costErrorPct)}</li>
                    <li>Margen {pct(v.metrics.realizedMarginPct)}</li>
                    <li>A tiempo {pct(v.metrics.onTimeRate * 100, 0)}</li>
                    <li>n = {v.metrics.sampleSize}</li>
                  </ul>
                )}
                {s !== 'champion' && (
                  <div className="row-btns">
                    <button className="btn btn-sm btn-primary" onClick={() => onAdvance(v.id)}>Avanzar</button>
                    <button className="btn btn-sm" onClick={() => setReg(reject(reg, v.id, today(), 'Rechazada manualmente'))}>Rechazar</button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        ))}
      </div>

      <Card title="Historial de versiones">
        <table className="table compact">
          <thead><tr><th>Versión</th><th>Etapa</th><th>Fecha</th><th>Nota</th></tr></thead>
          <tbody>
            {reg.versions.flatMap((v) => v.history.map((h, i) => ({ v, h, i }))).sort((a, b) => b.h.at.localeCompare(a.h.at)).map(({ v, h, i }) => (
              <tr key={`${v.id}-${i}`}><td>{v.id}</td><td>{STAGE_LABEL[h.stage]}</td><td>{h.at}</td><td>{h.note}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="fine">Los agentes no pueden reescribir código de producción, ampliar permisos, cambiar límites de gasto ni ejecutar compras.</p>
      </Card>
    </>
  );
}
