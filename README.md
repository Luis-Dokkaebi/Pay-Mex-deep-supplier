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

## Orquestación Semántica Recursiva Autoevolutiva · Nivel 4

`n4/orquestacion-n4.js` es la fuente canónica del producto único que vende todas las soluciones de Pay Mex como una sola oferta: **Paymex BTC Core — Orquestación Semántica Recursiva Autoevolutiva Nivel 4**.

Es un web component sin dependencias (`<orquestacion-n4>`), compatible con CSP `script-src 'self'`, con dos partes:

1. **Portada (primera pantalla, a pantalla completa):** símbolo y logotipo Paymex BTC (de `PayMexTriple/brand/`), nombre del producto, sitio y módulo en el que está el visitante, y las 13 soluciones integradas.
2. **Orquestación después del match (debajo):** la misma estructura de grafo de pay-mex-swarm (33 agentes, coordinador AG-33, grupos, capas Jerarquía / Flujo / Vigilancia / Coordinación, Malla 33×33, pestañas Bitácora / Expediente / Agente / Aprendizaje, fases 01–08), con nombres del flujo posterior al match:
   - **Match proveedores** (AG-05–08): match semántico proveedor ↔ comprador, verificación, scoring de confiabilidad y negociación.
   - **Red neuronal de tendencias** (AG-09–14 + IA1): perceptrón 4·5·1 sobre menciones de influencers, engagement, velocidad de crecimiento y sentimiento; decide qué artículos están de moda.
   - **Motor FX MXN/CNY** (AG-15–20 + IA3): velas con volatilidad estocástica, filtro de régimen oculto de Markov de 2 estados, soportes y resistencias de 20 velas y señales de reversión a la media (z-score) para posiciones alcistas y bajistas. Pay Mex asume el riesgo cambiario con una razón de cobertura y un tipo de cambio fijo al cliente.
   - **Centinelas** (AG-21–32), **Gobernanza N4** (AG-01–04) y externos (comprador MX, proveedor CN, influencers, mercado FX, banco SPEI, logística).
3. **15 enlaces con un solo formato:** cada solución (Deep Supplier, Tendencias, Open Bank, Quantum HFT, Investment, Bitinvestment, Tensor, Alfa, Gamma, Omega, Safe, App, Triple, Usuario, VC) se muestra con la misma tarjeta Paymexbtc Core: flujo, orquestador foco, hipótesis, tesis, métrica a validar y enlace a su sitio en Vercel. El sitio actual aparece marcado como «Estás aquí».
4. **Enjambre adaptado a cada sitio (`PERFILES`):** el grafo, las fases y el motor son iguales en todos los sitios. Cada sitio cambia su caso en el panel izquierdo y abre cada fase 01–08 con su propio evento en la bitácora, que también es el «qué hizo Pay Mex» del panel VC. El sitio se reconoce por el atributo `sitio` (coincidencia más larga: «Pay Mex Bitinvestment» es Bitinvestment).
5. **Panel VC · hedge fund al lado de la orquestación** (debajo en pantallas de menos de 1700 px), en orden estricto:
   - **Fase 1 — Ejecución y despliegue multi-agente:** AG-33 → 4 orquestadores (AG-01, AG-05, AG-09, AG-15) → sub-agentes, centinelas e IA, con agentes desplegados y último evento en vivo.
   - **Fase 2 — Qué hizo Pay Mex, paso a paso:** las 8 fases de la corrida con la evidencia que registra la bitácora y su estado.
   - **Fase 3 — Hipótesis y tesis de inversión:** se abre al terminar la ejecución (o con «Ver la tesis ahora»). Muestra la hipótesis y la tesis del sitio actual, los motores de ingreso, el riesgo con el centinela que lo controla y los números simulados de la corrida.

Todas las cifras son simuladas con fines demostrativos. La página lo dice y aclara que no es asesoría de inversión. A propósito, no nombra ni atribuye métodos de fondos o firmas de terceros.

### Uso

```html
<script src="/n4/orquestacion-n4.js" defer></script>
<orquestacion-n4 sitio="Pay Mex Gamma" modulo="Memorándum y evolución autoevolutiva"></orquestacion-n4>
```

En los sitios Next.js lo envuelve `components/OrquestacionN4.tsx` (`next/script` + `createElement`). Demo local: abrir `n4/index.html`.

### Sitios que lo llevan

Cada copia vive en `public/n4/orquestacion-n4.js` (en Appaymex: `n4/orquestacion-n4.js`). Al cambiar el archivo aquí, copiarlo encima de esas copias. No editar las copias.

| Repo | Punto de entrada |
|---|---|
| Pay-Mex-deep-supplier (pay-mex-swarm) | `app/index.html` · copia en `app/public/n4/` |
| Tensor-Bitinvestment | `index.html` |
| Pay-Mex-Bitinvestment | `app/page.tsx` |
| Pay-Mex-investment | `public/index.html` |
| Quantum-HFT-Pay-Mex | `src/app/page.tsx` |
| Pay-Mex-Open-bank | `src/app/page.tsx` |
| PayMexGamma | `app/page.tsx` |
| PayMexAlfa | `app/page.tsx` |
| PayMexOmega | `index.html` |
| PayMexSafe | `src/app/page.tsx` |
| Appaymex | `index.html` |
| Usuario-Pay-Mex | `public/index.html` |
| PayMexVC | `web/index.html` |
| PayMexTriple (fx-shield, risk-treasury, dynamic) | `apps/*/src/app/page.tsx`; componente en `shared/components/` |

## Dualidad N4 · consola de dos hojas de 33 agentes

`n4/dualidad-n4.js` es la fuente canónica de la consola **Dualidad N4**, réplica de la consola Pay Mex Dualidad (Hoja 1 / Hoja 2) como web component sin dependencias (`<dualidad-n4>`), compatible con CSP estricta (`script-src 'self'`, sin estilos en línea).

Se mantiene la orquestación semántica, recursiva y autoevolutiva supervisada:

- **Dos hojas de 33 agentes cada una** (1 raíz Nivel 4 + 3 orquestadores + 29 trabajadores, despachados en round-robin). La Hoja 1 lleva los procesos propios del sitio o empresa (OPS), la tesorería FX Pay Mex (FX) y los datos (DATA). La Hoja 2 lleva KYB, PLD y crédito (CRED).
- Cada salida se etiqueta **HECHO / HIPÓTESIS / SIMULACIÓN / RIESGO**; el panel izquierdo cuenta las etiquetas por corrida.
- **Aprendizaje:** al completar 33/33 cada hoja propone 3 ajustes de umbral en `PROPUESTO`. Solo se aprueban o rechazan después de marcar «Soy una persona y revisé el impacto». Las reglas legales (LFPIORPI, OFAC / PEP / 69-B, Travel Rule) están bloqueadas.
- **Sincronía:** Iniciar, Pausar, Paso, Reiniciar y velocidad (1×/2×/4×) se aplican a las dos hojas y a otras pestañas del mismo sitio (`BroadcastChannel`). Balances y permisos nunca se comparten.
- Fases 01–08 (Onboarding, KYB, operación del sitio, Tesorería FX, Fiscal SAT, Aduana o Regulación, Aprobación humana, Cierre).
- Todo es DEMO con datos sintéticos: ninguna llamada a SPEI, exchanges ni listas reales.

### Uso

```html
<script src="/n4/dualidad-n4.js" defer></script>
<!-- Sitio: el perfil (nombres de hojas, procesos, expediente) sale del atributo sitio -->
<dualidad-n4 sitio="Pay Mex Gamma" modulo="Memorándum y evolución autoevolutiva"></dualidad-n4>
<!-- Empresa: los procesos se derivan de su idea -->
<dualidad-n4 empresa="ADUANAFLOW" vertical="comercio exterior"
             idea="automatiza expedientes, clasificación documental y seguimiento aduanero para importadores"
             fx="1" numero="1"></dualidad-n4>
```

Atributo opcional `hoja="2"` para abrir en la Hoja 2. Un `sitio` sin perfil propio obtiene un perfil genérico válido.

| Sitio | Hoja 1 | Hoja 2 |
|---|---|---|
| Pay Mex Deep Supplier | Supplier | Auditor |
| Pay Mex Tensor | Tensor | Validador |
| Pay Mex Bitinvestment | Quant | Comité |
| Pay Mex Investment | Memo | Diligencia |
| Pay Mex Quantum HFT | Quantum | Control |
| Pay Mex Open Bank | OpenBank | Consent |
| Pay Mex Gamma | Gamma | Gobierno |
| Pay Mex Alfa | Alfa | Custodia |
| Pay Mex Omega | Omega | Riesgo |
| Pay Mex Safe | Safe | Siniestros |
| Pay Mex App | App | Guardián |
| Pay Mex Usuario | Usuario | Confianza |
| Pay Mex VC | Radar | Tesis |
| Pay Mex Triple · Dynamic / FX Shield / Risk & Treasury | Dynamic / Shield / Treasury | Evaluador / Vigía / Riesgo |
| 100 startups (100-star-up-de-Pay-Mex) | nombre de la startup | Pay Mex |

Va debajo de `<orquestacion-n4>` en cada sitio de la tabla anterior (en Next.js con el wrapper `DualidadN4.tsx`, junto a `OrquestacionN4.tsx`). En 100-star-up-de-Pay-Mex se abre en un diálogo al dar clic en la tarjeta de cada startup del directorio, o con el botón «Orquestación N4» de su ficha.

Las copias viven junto a cada `orquestacion-n4.js`. Al cambiar el archivo aquí, copiarlo encima de esas copias. No editar las copias.

Pruebas del núcleo: `node --test n4/dualidad-n4.test.mjs`.
