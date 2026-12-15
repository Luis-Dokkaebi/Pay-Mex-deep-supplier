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
| PayMexTriple (fx-shield, risk-treasury, dynamic) | `apps/*/src/app/page.tsx`; componente en `shared/components/` |
