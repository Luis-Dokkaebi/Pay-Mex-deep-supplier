/**
 * Los 33 agentes de Pay Mex orquestados por Kiilonova Core, en 5 escuadrones.
 * `runsInDemo` indica si el agente tiene un motor que corre en esta demo
 * (cálculo real y determinista) o si su integración está en curso.
 */

export type Squad = 'Demanda' | 'Producto' | 'Abastecimiento global' | 'Costo y riesgo' | 'Decisión y gobernanza';

export interface Agent33 {
  readonly id: string;
  readonly name: string;
  readonly squad: Squad;
  readonly does: string;
  readonly swarm: string | null;
  readonly runsInDemo: boolean;
}

export const SQUADS: readonly { readonly name: Squad; readonly color: string }[] = [
  { name: 'Demanda', color: '#f59e0b' },
  { name: 'Producto', color: '#ec4899' },
  { name: 'Abastecimiento global', color: '#2dd4bf' },
  { name: 'Costo y riesgo', color: '#60a5fa' },
  { name: 'Decisión y gobernanza', color: '#a78bfa' },
];

const a = (n: number, name: string, squad: Squad, does: string, swarm: string | null, runsInDemo: boolean): Agent33 => ({
  id: `PMX-${String(n).padStart(2, '0')}`,
  name,
  squad,
  does,
  swarm,
  runsInDemo,
});

export const AGENTS_33: readonly Agent33[] = [
  a(1, 'Radar social', 'Demanda', 'Detecta productos que aceleran en TikTok, Instagram y Facebook', '×3 por red', false),
  a(2, 'Intención de compra', 'Demanda', 'Separa "lo quiero" y "ya lo compré" de simples likes', null, true),
  a(3, 'Geo-demanda', 'Demanda', 'Agrega señales por estado sin guardar ubicación exacta', '×32 estados', true),
  a(4, 'Estacionalidad', 'Demanda', 'Calendario comercial: Buen Fin, Navidad, Reyes, regreso a clases', null, true),
  a(5, 'Creadores', 'Demanda', 'Distingue tendencia real de campaña de un solo influencer', null, false),
  a(6, 'Precios de mercado', 'Demanda', 'Precio de venta observado en marketplaces mexicanos', '×4 canales', false),
  a(7, 'Identidad de producto', 'Producto', 'Une variantes y nombres distintos del mismo producto', null, true),
  a(8, 'Score de oportunidad', 'Producto', 'Pondera intención, tendencia, margen y evidencia', null, true),
  a(9, 'Margen', 'Producto', 'Precio sugerido y margen tras costo puesto', null, true),
  a(10, 'Regulación y NOM', 'Producto', 'Normas, etiquetado y permisos por tipo de producto', null, false),
  a(11, 'Similares', 'Producto', 'Recomienda productos afines con tendencia', null, true),
  a(12, 'Planner de abastecimiento', 'Abastecimiento global', 'Decide países y número de subagentes por búsqueda', null, true),
  a(13, 'Discovery', 'Abastecimiento global', 'Encuentra fábricas en clústeres de cada país', '×8 países', true),
  a(14, 'Identidad de proveedor', 'Abastecimiento global', 'Verifica licencia, antigüedad y existencia física', '×1 por fábrica', true),
  a(15, 'Calidad', 'Abastecimiento global', 'Defectos, muestras e inspección previa al embarque', null, true),
  a(16, 'Negociador de MOQ', 'Abastecimiento global', 'Prepara contraofertas por volumen (no vinculantes)', null, false),
  a(17, 'Incoterms', 'Abastecimiento global', 'Responsabilidades FOB, CIF y DDP', null, false),
  a(18, 'Cumplimiento y sanciones', 'Abastecimiento global', 'Listas de sanciones y riesgo de trabajo forzoso', null, false),
  a(19, 'Riesgo país', 'Abastecimiento global', 'Estabilidad política, cambiaria y logística', '×8 países', true),
  a(20, 'Normalizador de cotizaciones', 'Abastecimiento global', 'Convierte cotizaciones a MXN por pieza puesta', null, true),
  a(21, 'Aduanas', 'Costo y riesgo', 'Arancel por tratado y fracción, DTA e IVA', null, true),
  a(22, 'Logística', 'Costo y riesgo', 'Rutas, tránsito y transbordos a Manzanillo y Veracruz', null, true),
  a(23, 'Tipo de cambio', 'Costo y riesgo', 'Rango USD/MXN y exposición del pedido', null, true),
  a(24, 'Costo puesto', 'Costo y riesgo', 'Desglose completo hasta el almacén del cliente', null, true),
  a(25, 'Monte Carlo', 'Costo y riesgo', 'Miles de escenarios de costo y margen', '×2,000 escenarios', true),
  a(26, 'Pronóstico geopolítico', 'Costo y riesgo', 'Año Nuevo Chino, aranceles, T-MEC y fletes', null, true),
  a(27, 'Crítico', 'Costo y riesgo', 'Estresa el plan con choques de flete y tipo de cambio', null, true),
  a(28, 'Optimizador de transacción', 'Decisión y gobernanza', 'Frente de Pareto costo-tiempo-riesgo', null, true),
  a(29, 'Verificador de evidencia', 'Decisión y gobernanza', 'Recalcula y bloquea resultados contradictorios', null, true),
  a(30, 'Política de compra', 'Decisión y gobernanza', 'Comprar, esperar o negociar, con razones', null, true),
  a(31, 'Champion / challenger', 'Decisión y gobernanza', 'Prueba políticas nuevas y revierte si empeoran', null, true),
  a(32, 'Expediente', 'Decisión y gobernanza', 'Arma el expediente auditable de cada pedido', null, true),
  a(33, 'Aprobación humana', 'Decisión y gobernanza', 'Ningún pago ni contrato sin autorización explícita', null, true),
];
