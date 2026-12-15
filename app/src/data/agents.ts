/**
 * Catálogo de agentes de Pay Mex.
 *
 * Nota de auditoría: el documento de producto menciona "33 agentes ya definidos".
 * Este repositorio no contenía código de esos agentes al iniciar (solo README).
 * El catálogo de abajo es la capa de especialistas implementada aquí; los 33
 * agentes previos quedan como REQUIERE INTEGRACIÓN cuando se localice su código.
 */

export type AgentStatus = 'MOTOR LOCAL' | 'SIMULACIÓN' | 'EN DESARROLLO' | 'REQUIERE INTEGRACIÓN';
export type Layer = 'Orquestación' | 'Dominio' | 'Subagente de enjambre' | 'Verificación' | 'Gobernanza';

export interface AgentDef {
  readonly name: string;
  readonly layer: Layer;
  readonly objective: string;
  readonly inputs: string;
  readonly outputs: string;
  readonly tools: string;
  readonly permissions: string;
  readonly status: AgentStatus;
}

const READ_ONLY = 'Solo lectura; sin dinero ni compromisos';

export const AGENTS: readonly AgentDef[] = [
  { name: 'Meta-orquestador', layer: 'Orquestación', objective: 'Recibir objetivo y crear plan de trabajo', inputs: 'Objetivo, contexto de cliente', outputs: 'DAG de tareas', tools: 'Ejecutor DAG', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Planner', layer: 'Orquestación', objective: 'Descomponer objetivo y decidir subagentes bajo demanda', inputs: 'Producto, proveedores candidatos', outputs: 'Tareas + nº de subagentes', tools: 'Plantillas de enjambre', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Influencer & Market Agent', layer: 'Dominio', objective: 'Agregar señales por estado sin confundir atención con ventas', inputs: 'Señales autorizadas', outputs: 'Agregado por estado', tools: 'Clasificador de intención', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'Product Agent', layer: 'Dominio', objective: 'Identidad de producto, variantes y score', inputs: 'Ficha de producto', outputs: 'Opportunity Score heurístico', tools: 'Score ponderado', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Payments Agent', layer: 'Dominio', objective: 'Modalidad de pago opcional', inputs: 'Términos del proveedor', outputs: 'Opciones de pago', tools: '—', permissions: 'Sin acceso a fondos', status: 'REQUIERE INTEGRACIÓN' },
  { name: 'Supplier Discovery', layer: 'Subagente de enjambre', objective: 'Encontrar fabricantes y distribuidores', inputs: 'Producto', outputs: 'Proveedores candidatos', tools: 'Catálogo de ejemplo', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'Supplier Identity', layer: 'Subagente de enjambre', objective: 'Verificar identidad y existencia (uno por proveedor)', inputs: 'Expediente de proveedor', outputs: 'Verificado / no verificado + método', tools: 'Revisión documental', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'Quote Normalizer', layer: 'Subagente de enjambre', objective: 'Convertir cotizaciones a MXN/unidad puesta', inputs: 'Cotizaciones', outputs: 'Alternativas comparables', tools: 'Motor de costo puesto', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Quality Agent', layer: 'Subagente de enjambre', objective: 'Defectos, certificaciones, muestras', inputs: 'Historial de calidad', outputs: 'Tasa de defectos', tools: '—', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'MOQ Negotiator', layer: 'Subagente de enjambre', objective: 'Comparar escalas y preparar borradores de negociación', inputs: 'Escalas de precio', outputs: 'Borrador (no vinculante)', tools: '—', permissions: 'No compromete al cliente', status: 'EN DESARROLLO' },
  { name: 'Trade Terms Agent', layer: 'Subagente de enjambre', objective: 'Incoterms y responsabilidades', inputs: 'Términos', outputs: 'Matriz de responsabilidades', tools: '—', permissions: READ_ONLY, status: 'EN DESARROLLO' },
  { name: 'FX Agent', layer: 'Subagente de enjambre', objective: 'Exposición cambiaria', inputs: 'Rango de TC', outputs: 'Distribución de TC', tools: 'Monte Carlo', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'Customs Agent', layer: 'Subagente de enjambre', objective: 'Requisitos y arancel con incertidumbre explícita', inputs: 'Producto', outputs: 'Estado de clasificación', tools: 'Perfil fiscal versionado', permissions: 'Requiere revisión aduanal humana', status: 'REQUIERE INTEGRACIÓN' },
  { name: 'Logistics Agent', layer: 'Subagente de enjambre', objective: 'Rutas y tiempos', inputs: 'Origen/destino', outputs: 'Rutas cotizadas', tools: 'Tabla de rutas de ejemplo', permissions: READ_ONLY, status: 'SIMULACIÓN' },
  { name: 'Transaction Optimizer', layer: 'Subagente de enjambre', objective: 'Pareto y mejor equilibrio ajustado por riesgo', inputs: 'Alternativas, restricciones', outputs: 'Recomendación explicada', tools: 'Optimizador multiobjetivo', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Landed-Cost Monte Carlo', layer: 'Subagente de enjambre', objective: 'Distribución de costo y margen', inputs: 'Plan recomendado', outputs: 'p5/p50/p95', tools: 'RNG con semilla', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Risk Agent', layer: 'Subagente de enjambre', objective: 'Fraude, concentración y disrupciones', inputs: 'Identidades, plan', outputs: 'Score de riesgo', tools: 'Reglas', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Evidence Verifier', layer: 'Verificación', objective: 'Bloquear resultados contradictorios', inputs: 'Plan, cálculos, fuentes', outputs: 'Aprobado o BLOQUEADO', tools: 'Recalculo determinista', permissions: 'Puede bloquear', status: 'MOTOR LOCAL' },
  { name: 'Critic Agent', layer: 'Verificación', objective: 'Escenarios adversos', inputs: 'Plan, Monte Carlo', outputs: 'Margen bajo estrés', tools: 'Shock TC/flete', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Policy Manager', layer: 'Gobernanza', objective: 'BUY/WAIT/NEGOTIATE y versionado de políticas', inputs: 'Todo el expediente', outputs: 'Decisión + condiciones de cambio', tools: 'Política v1 + champion/challenger', permissions: 'No ejecuta compras', status: 'MOTOR LOCAL' },
  { name: 'Generator', layer: 'Gobernanza', objective: 'Expediente auditable', inputs: 'Resultados', outputs: 'Expediente con fuentes', tools: '—', permissions: READ_ONLY, status: 'MOTOR LOCAL' },
  { name: 'Human Approval', layer: 'Gobernanza', objective: 'Autorizar dinero, contratos, datos sensibles', inputs: 'Expediente', outputs: 'Aprobación explícita', tools: 'UI de aprobación', permissions: 'Único que autoriza compras', status: 'EN DESARROLLO' },
];

export const LEGACY_AGENTS_NOTE =
  'El documento menciona 33 agentes existentes. No se encontró su código en el repositorio; se integrarán como especialistas cuando estén disponibles.';
