# Pay-Mex-deep-supplier

Pay Mex — Swarm Orchestrator: inteligencia comercial geolocalizada y optimización de cada
transacción de importación China → México. La app vive en `app/` (Vite + React + TypeScript).

## Vistas

| Ruta | Para quién | Qué muestra |
| --- | --- | --- |
| `#/vc` (inicio) | Inversionistas | Recorrido de 7 pasos: app del cliente, tendencias, enjambre de 33 agentes (Kiilonova Core), pronóstico de costo, decisión y matemática del negocio |
| `#/app` | Cliente | App móvil: catálogo, ficha de producto, carrito con −10% en playeras desde 1,000 piezas, swipe de tendencias navideñas, búsqueda de fábricas en 8 países |
| `#/resumen`, `#/usuario`, … | Operación | Consola original (radar, inteligencia de producto, sala de control, agentes, gobernanza) |

Es una demo del producto con datos de ejemplo: cotizaciones, fábricas y métricas de tendencia
son ficticias. Los enlaces a TikTok, Instagram y Facebook abren páginas públicas de hashtag reales;
no hay publicaciones, creadores ni ventas inventadas. Las fotos de producto son ilustraciones SVG;
para usar fotos reales, coloca el archivo en `app/public/img/` y asigna su ruta al campo `image`
del producto en `app/src/data/catalog.ts`.

## Qué incluye

| Módulo | Archivo | Estado |
| --- | --- | --- |
| Costo puesto en México (IGI, DTA, IVA, contingencia) + Monte Carlo | `app/src/lib/landedCost.ts` | Motor local |
| Optimizador multiobjetivo con frontera de Pareto | `app/src/lib/optimizer.ts` | Motor local |
| Política BUY / WAIT / NEGOTIATE con reglas duras | `app/src/lib/decisionPolicy.ts` | Motor local |
| Product Opportunity Score (heurístico, sin calibrar) | `app/src/lib/opportunityScore.ts` | Motor local |
| Ejecutor DAG asíncrono (concurrencia, timeouts, reintentos, presupuesto) | `app/src/lib/dag.ts` | Motor local |
| Enjambre de evaluación con subagentes bajo demanda | `app/src/lib/swarm.ts` | Motor local, latencia simulada |
| Gobernanza champion/challenger con rollback | `app/src/lib/governance.ts` | Motor local |
| Señales: promoción / intención / compra reportada / confirmada | `app/src/lib/signals.ts` | Motor local |
| 32 entidades, ubicación aproximada con consentimiento | `app/src/lib/geo.ts` | Motor local |
| Productos, proveedores, creadores y señales | `app/src/data/demo.ts` | **Datos de ejemplo (ficticios)** |
| Redes sociales, marketplaces, navieras, aduanas, pagos | — | Requiere integración |

Las tasas fiscales son supuestos de trabajo versionados y requieren validación aduanal.
La app no ejecuta compras: toda decisión requiere aprobación humana.

## Desarrollo

```bash
cd app
npm ci
npm run dev        # servidor local
npm test           # pruebas unitarias (Vitest)
npm run build      # build de producción en app/dist
```

## Despliegue en Vercel

`vercel.json` en la raíz ya indica cómo instalar y construir `app/`. Importa el repositorio
en Vercel con la configuración por defecto (Root Directory = raíz del repo), o ejecuta
`vercel --prod` desde la raíz con la CLI autenticada.