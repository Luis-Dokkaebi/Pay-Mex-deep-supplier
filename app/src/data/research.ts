/**
 * Referencias de investigación citadas en el documento de producto.
 * Los resultados reportados pertenecen a cada paper y NO se atribuyen a Pay Mex.
 * Disponibilidad de texto, código y licencia: pendiente de verificar antes de reutilizar.
 */

export interface ResearchRef {
  readonly line: string;
  readonly title: string;
  readonly authors: string;
  readonly venue: string;
  readonly url: string;
  readonly idea: string;
  readonly applied: string;
  readonly whereInApp: string;
}

export const RESEARCH: readonly ResearchRef[] = [
  {
    line: 'Optimización multiagente — Línea 1',
    title: 'Curriculum-learning-driven hierarchical multi-agent deep RL for collaborative scheduling in complex supply chain networks',
    authors: 'Jingya Dong et al.',
    venue: 'Mechanical Sciences, 2026',
    url: 'https://doi.org/10.5194/ms-17-671-2026',
    idea: 'Agentes jerárquicos y currículo de escenarios simples a complejos.',
    applied: 'Plan de entrenamiento por niveles (1 SKU/1 proveedor → multi-proveedor). Aún no hay RL entrenado.',
    whereInApp: 'Gobernanza · EN DESARROLLO',
  },
  {
    line: 'Optimización multiagente — Línea 2',
    title: 'A multi-agent RL approach for dynamic supply–demand matching under time variant supply chain topology',
    authors: 'Xiaobin Li et al.',
    venue: 'Computers & Industrial Engineering, 2026',
    url: 'https://doi.org/10.1016/j.cie.2026.112415',
    idea: 'Red dinámica de suministro con GNN + Q-Mixing.',
    applied: 'Grafo comercial con procedencia y fecha por relación. GNN: REQUIERE INTEGRACIÓN.',
    whereInApp: 'Radar · grafo creador → producto → estado',
  },
  {
    line: 'Optimización multiagente — Línea 3',
    title: 'Multi-Agent Deep Reinforcement Learning for Multi-Echelon Inventory Management',
    authors: 'Xiaotian Liu, Ming Hu, Yijie Peng, Yaodong Yang',
    venue: 'Production and Operations Management, 2025',
    url: 'https://doi.org/10.1177/10591478241305863',
    idea: 'HAPPO; coordinación de agentes con objetivos locales sin dañar el global.',
    applied: 'Agentes con objetivos locales y función objetivo global del optimizador.',
    whereInApp: 'Control Room · optimizador',
  },
  {
    line: 'Stanford — Línea 1',
    title: 'In-the-Flow Agentic System Optimization for Effective Planning and Tool Use (AgentFlow)',
    authors: 'Zhuofeng Li et al.',
    venue: 'ICLR 2026',
    url: 'https://arxiv.org/abs/2510.05592',
    idea: 'Separación planner / executor / verifier / generator; Flow-GRPO.',
    applied: 'El enjambre separa Planner, agentes ejecutores, Evidence Verifier y Generator.',
    whereInApp: 'Swarm Orchestrator',
  },
  {
    line: 'Stanford — Línea 2',
    title: 'AI Metropolis: Scaling LLM-based Multi-Agent Simulation with Out-of-order Execution',
    authors: 'Zhiqiang Xie et al.',
    venue: 'MLSys 2025',
    url: 'https://mast.stanford.edu/pubs/ai_metropolis_scaling_large_language_model_based_multi_agent_simulation_with_out_of_order_execution/',
    idea: 'Ejecución asíncrona que espera solo por dependencias reales.',
    applied: 'Ejecutor DAG con concurrencia, timeouts, reintentos, presupuesto e idempotencia.',
    whereInApp: 'Swarm Orchestrator · métrica de paralelismo',
  },
  {
    line: 'Stanford — Línea 3',
    title: 'Agent JIT Compilation for Latency-Optimizing Web Agent Planning and Scheduling',
    authors: 'Caleb Winston, Ron Yifeng Wang, Azalia Mirhoseini, Christos Kozyrakis',
    venue: 'ICML 2026',
    url: 'https://mast.stanford.edu/pubs/jit_planner/',
    idea: 'Planes alternativos validados con pre/postcondiciones y costo estimado por Monte Carlo.',
    applied: 'Alternativas proveedor × ruta validadas con restricciones duras y Monte Carlo de costo.',
    whereInApp: 'Product Intelligence · Control Room',
  },
];
