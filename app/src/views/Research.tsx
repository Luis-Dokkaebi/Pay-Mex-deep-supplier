import { Badge, Card, PageHead } from '../components/ui';
import { RESEARCH } from '../data/research';

export function Research() {
  return (
    <>
      <PageHead
        title="Base de investigación"
        subtitle="Investigación académica en optimización multiagente y cadenas de suministro usada como inspiración técnica. Sus resultados pertenecen a cada paper y no se atribuyen a Pay Mex."
        badges={<Badge tone="warn">Licencia y código: por verificar</Badge>}
      />
      <div className="research">
        {RESEARCH.map((r) => (
          <Card key={r.url} title={r.title} aside={<small>{r.line}</small>}>
            <p className="muted">{r.authors} · {r.venue}</p>
            <dl className="kv">
              <dt>Idea</dt><dd>{r.idea}</dd>
              <dt>Aplicación</dt><dd>{r.applied}</dd>
              <dt>En la app</dt><dd>{r.whereInApp}</dd>
            </dl>
            <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>
          </Card>
        ))}
      </div>
      <Card title="Protocolo de evaluación (pendiente de datos reales)">
        <p>
          Antes de afirmar que Pay Mex es más eficiente: backtesting temporal sin fuga de datos futuros, holdout por estado y categoría,
          ablaciones por agente, calibración de confianza y comparación contra búsqueda manual, reglas heurísticas, optimización determinista
          y orquestación sin aprendizaje. Reportar media, mediana, intervalos, percentiles, tamaño de muestra y limitaciones.
        </p>
        <Badge tone="dev">EN DESARROLLO</Badge>
      </Card>
    </>
  );
}
