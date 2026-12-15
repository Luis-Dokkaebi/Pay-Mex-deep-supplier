# Pay-Mex-deep-supplier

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
