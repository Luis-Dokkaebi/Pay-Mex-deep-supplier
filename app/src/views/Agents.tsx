import { useState } from 'react';
import { Badge, Card, PageHead, StatusBadge } from '../components/ui';
import { AGENTS, LEGACY_AGENTS_NOTE, type Layer } from '../data/agents';

const LAYERS: readonly Layer[] = ['Orquestación', 'Dominio', 'Subagente de enjambre', 'Verificación', 'Gobernanza'];

export function Agents() {
  const [selected, setSelected] = useState(AGENTS[0].name);
  const agent = AGENTS.find((a) => a.name === selected) ?? AGENTS[0];
  return (
    <>
      <PageHead
        title="Swarm · Catálogo de agentes"
        subtitle="Capa de especialistas que el meta-orquestador combina en enjambres por operación. Cada agente declara permisos: ninguno mueve dinero."
        badges={<Badge tone="integ">33 agentes previos: REQUIERE INTEGRACIÓN</Badge>}
      />
      <p className="alert soft">{LEGACY_AGENTS_NOTE}</p>
      <div className="grid-agents">
        <div className="agent-layers">
          {LAYERS.map((layer) => (
            <Card key={layer} title={layer}>
              <div className="agent-list">
                {AGENTS.filter((a) => a.layer === layer).map((a) => (
                  <button key={a.name} className={`agent-pill ${a.name === selected ? 'active' : ''}`} onClick={() => setSelected(a.name)}>
                    {a.name}
                    <StatusBadge status={a.status} />
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
        <Card title={agent.name} aside={<StatusBadge status={agent.status} />} className="sticky">
          <dl className="kv">
            <dt>Capa</dt><dd>{agent.layer}</dd>
            <dt>Objetivo</dt><dd>{agent.objective}</dd>
            <dt>Entradas</dt><dd>{agent.inputs}</dd>
            <dt>Salidas</dt><dd>{agent.outputs}</dd>
            <dt>Herramientas</dt><dd>{agent.tools}</dd>
            <dt>Permisos</dt><dd>{agent.permissions}</dd>
          </dl>
          <p className="fine">Costo, latencia e historial por agente se miden en cada ejecución del Control Room.</p>
        </Card>
      </div>
    </>
  );
}
