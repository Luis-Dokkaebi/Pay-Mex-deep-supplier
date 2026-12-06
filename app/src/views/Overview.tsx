import type { Nav } from '../App';
import { Badge, Card, PageHead, StatusBadge } from '../components/ui';
import { LEGACY_AGENTS_NOTE } from '../data/agents';

const CYCLE = ['Señal de demanda', 'Producto', 'Validación', 'Proveedor', 'Costo total', 'Decisión', 'Importación', 'Logística', 'Entrega', 'Venta', 'Aprendizaje'];

const LAYERS: readonly { name: string; done: string; status: string }[] = [
  { name: '1 · Eventos y datos', done: 'Esquemas tipados de señales con procedencia y fechas de publicación/captura.', status: 'EN DESARROLLO' },
  { name: '2 · Grafo comercial', done: 'Creador → publicación → producto → estado → señal → venta verificada (si existe).', status: 'SIMULACIÓN' },
  { name: '3 · Orquestación', done: 'DAG asíncrono: concurrencia, timeouts, reintentos, presupuesto e idempotencia.', status: 'MOTOR LOCAL' },
  { name: '4 · Inteligencia', done: 'Costo puesto, Monte Carlo, Pareto, score heurístico, clasificador de intención.', status: 'MOTOR LOCAL' },
  { name: '5 · Verificación y gobernanza', done: 'Verificador que bloquea, crítico adverso, champion/challenger con rollback.', status: 'MOTOR LOCAL' },
  { name: '6 · Experiencia', done: 'Radar, ficha de producto, control room, vista móvil de usuario.', status: 'MOTOR LOCAL' },
];

const CRITERIA: readonly [string, boolean, string][] = [
  ['Distingue promoción, intención y compra verificada', true, 'signals.ts + Radar'],
  ['El mapa no inventa señales por estado', true, 'Estados sin datos se muestran rayados'],
  ['Ubicación precisa requiere consentimiento', true, 'Vista usuario: consentimiento explícito, coordenadas descartadas'],
  ['Recomendación con fuentes, fecha y confianza', true, 'Expediente del Control Room'],
  ['Costo total con componentes y supuestos', true, 'Product Intelligence'],
  ['BUY / WAIT / NEGOTIATE explica la decisión', true, 'Razones, faltantes y condiciones de cambio'],
  ['≥ 2 alternativas comparables', true, 'Proveedor × ruta con frontera de Pareto'],
  ['Agentes según dependencias reales', true, 'Ejecutor DAG; latencia simulada'],
  ['Subagentes bajo demanda con límites', true, 'Uno por proveedor; timeout y presupuesto'],
  ['Verificadores bloquean contradicciones', true, 'Evidence Verifier'],
  ['Ninguna compra real sin autorización', true, 'No existe integración de compra'],
  ['Políticas versionadas y reversibles', true, 'Gobernanza'],
  ['Comparación contra baselines', false, 'Requiere operaciones reales'],
  ['Latencia, costo, error por transacción', true, 'Métricas del Control Room'],
  ['Funciones incompletas etiquetadas', true, 'Insignias en toda la app'],
];

export function Overview({ nav }: { nav: Nav }) {
  return (
    <>
      <PageHead
        title="Infraestructura de inteligencia y ejecución comercial"
        subtitle="Pay Mex no es un chatbot que recomienda productos: orquesta enjambres de agentes que descubren oportunidades, validan proveedores, optimizan cada transacción y aprenden del resultado real."
        badges={<Badge tone="sim">Datos de ejemplo</Badge>}
      />

      <div className="cycle" aria-label="Ciclo comercial">
        {CYCLE.map((c, i) => (
          <span key={c} className="cycle-step">
            <i>{String(i + 1).padStart(2, '0')}</i>
            {c}
          </span>
        ))}
      </div>

      <div className="grid-2">
        <Card title="Auditoría · Fase 0" aside={<Badge tone="warn">Hallazgo</Badge>}>
          <ul className="plain">
            <li>Repositorio inicial: solo <code>README.md</code> y configuración de herramientas. Sin código de aplicación.</li>
            <li>{LEGACY_AGENTS_NOTE}</li>
            <li>Sin APIs externas conectadas: redes sociales, marketplaces, navieras, aduanas y pagos quedan como <b>REQUIERE INTEGRACIÓN</b>.</li>
            <li>Pagos (BTC/stablecoins) son opcionales: el flujo funciona sin ellos.</li>
          </ul>
        </Card>
        <Card title="Empieza aquí">
          <div className="cta-list">
            <button className="btn" onClick={() => nav.go('radar')}>Explorar radar por estado</button>
            <button className="btn" onClick={() => nav.go('producto')}>Ver ficha de producto y costo puesto</button>
            <button className="btn btn-primary" onClick={() => nav.go('control')}>Ejecutar enjambre de evaluación</button>
            <button className="btn" onClick={() => nav.go('usuario')}>Ver como usuario (móvil)</button>
          </div>
        </Card>
      </div>

      <Card title="Arquitectura por capas">
        <div className="layers">
          {LAYERS.map((l) => (
            <div key={l.name} className="layer">
              <div className="layer-head">
                <strong>{l.name}</strong>
                <StatusBadge status={l.status} />
              </div>
              <p>{l.done}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Criterios de aceptación (sección 13)" aside={<small>{CRITERIA.filter((c) => c[1]).length}/{CRITERIA.length} cubiertos en demo</small>}>
        <table className="table">
          <tbody>
            {CRITERIA.map(([c, ok, where]) => (
              <tr key={c}>
                <td>{ok ? <Badge tone="ok">Cubierto</Badge> : <Badge tone="dev">Pendiente</Badge>}</td>
                <td>{c}</td>
                <td className="muted">{where}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
