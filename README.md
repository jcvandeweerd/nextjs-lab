# nextjs-lab

Persoonlijke site van Christian van de Weerd. Een *weerd* is land tussen het water: de hero is een
rivier die om eilanden stroomt, en de site laat zijn eigen architectuur zien.

## Architectuur

| Onderdeel | Rendert | Waarom |
| --- | --- | --- |
| Pagina | statische schil (Cache Components) | TTFB vanaf het CDN |
| `stream-stamp.tsx` | per request, in `<Suspense>` | laat streaming echt gebeuren |
| `proof.tsx` | `'use cache'` met `cacheLife('max')` | tijdstempel van de schil |
| `/stroom/[variant]` | bij de build, SVG | eerste beeld, en eindbeeld zonder WebGL of met reduced motion |
| `river.tsx`, `delta.tsx`, `simulator.tsx`, `vitals.tsx`, `xray-toggle.tsx` | client | luisteren, meten of bewegen |

`lib/field.ts` beschrijft de eilanden één keer. De SVG-poster rekent er op de server stroomlijnen
mee uit, de shader in `lib/river.ts` doet hetzelfde per pixel. Scrollen beweegt de camera in de
shader en zet `--zoom`, zodat titel en labels in CSS meebewegen. Onderaan lost `lib/flow.ts` de
vergelijking van Laplace live op rond de letters van "Weerd". De enige runtime-dependencies zijn
Next.js en React.

## Ontwikkelen

```sh
npm install
npm run dev
npm run lint && npm run typecheck && npm test && npm run build
```
