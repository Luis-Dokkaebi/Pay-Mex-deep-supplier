import type { TaskSpec, TaskStatus } from '../lib/dag';

interface DagViewProps {
  readonly tasks: readonly TaskSpec[];
  readonly status: Readonly<Record<string, TaskStatus>>;
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
}

const COL_W = 158;
const ROW_H = 46;
const NODE_W = 142;
const NODE_H = 34;

/** Profundidad = 1 + máxima profundidad de dependencias (capas topológicas). */
function depths(tasks: readonly TaskSpec[]): Record<string, number> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const memo: Record<string, number> = {};
  const depth = (id: string): number => {
    if (memo[id] !== undefined) return memo[id];
    const deps = byId.get(id)?.deps ?? [];
    memo[id] = deps.length === 0 ? 0 : 1 + Math.max(...deps.map(depth));
    return memo[id];
  };
  tasks.forEach((t) => depth(t.id));
  return memo;
}

export function DagView({ tasks, status, selected, onSelect }: DagViewProps) {
  const d = depths(tasks);
  const layers: string[][] = [];
  tasks.forEach((t) => {
    (layers[d[t.id]] ??= []).push(t.id);
  });
  const pos: Record<string, { x: number; y: number }> = {};
  layers.forEach((ids, col) => ids.forEach((id, row) => (pos[id] = { x: 8 + col * COL_W, y: 8 + row * ROW_H })));
  const width = layers.length * COL_W + 8;
  const height = Math.max(...layers.map((l) => l.length)) * ROW_H + 8;

  return (
    <div className="dag-scroll">
      <svg viewBox={`0 0 ${width} ${height}`} className="dag" role="group" aria-label="DAG de tareas del enjambre">
        {tasks.flatMap((t) =>
          t.deps.map((dep) => {
            const a = pos[dep];
            const b = pos[t.id];
            const live = status[dep] === 'completed' && (status[t.id] === 'running' || status[t.id] === 'verifying');
            const done = status[dep] === 'completed' && status[t.id] === 'completed';
            return (
              <path
                key={`${dep}->${t.id}`}
                d={`M${a.x + NODE_W},${a.y + NODE_H / 2} C${a.x + NODE_W + 12},${a.y + NODE_H / 2} ${b.x - 12},${b.y + NODE_H / 2} ${b.x},${b.y + NODE_H / 2}`}
                className={`edge ${live ? 'edge-live' : ''} ${done ? 'edge-done' : ''}`}
              />
            );
          }),
        )}
        {tasks.map((t) => {
          const p = pos[t.id];
          const st = status[t.id] ?? 'waiting';
          return (
            <g
              key={t.id}
              className={`node node-${st} ${selected === t.id ? 'node-selected' : ''}`}
              transform={`translate(${p.x},${p.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${t.agent}: ${st}`}
              onClick={() => onSelect(t.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(t.id)}
            >
              <title>{`${t.agent} — ${t.label} (${st})`}</title>
              <rect width={NODE_W} height={NODE_H} rx={8} />
              <circle cx={12} cy={NODE_H / 2} r={4} className="node-dot" />
              <text x={22} y={NODE_H / 2 + 4}>
                {t.agent.length > 18 ? `${t.agent.slice(0, 17)}…` : t.agent}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
