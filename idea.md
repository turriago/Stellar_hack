# CONTEXTO MAESTRO — FAROL (Hackathon Bloque Solidario · Stellar)

## 1. Qué es el proyecto
**Farol** es una aplicación cívica y móvil-first para seguir entregas de fundaciones en el Atlántico (Colombia) sobre un mapa interactivo.
- **Problema:** Los ciudadanos no donan por miedo a que el dinero se pierda o no llegue a los barrios, y las fundaciones pequeñas no tienen liquidez para comprar insumos por adelantado.
- **Solución:** El dinero aportado entra a una **caja segura por etapas (escrow en Stellar)** vinculada a una zona del mapa y solo se libera cuando se cumplen hitos verificables con fotos y facturas selladas en **IPFS**, validados por un líder comunitario del barrio.
- **Caso estrella para la demo (19 de diciembre):** Campaña en **Galapa (Villa Olímpica)** — *"60 juguetes para la novena del 23 de diciembre"* (`$1.800.000 COP` / `~450 USDC`).

## 2. Flujo de la aplicación (3 estados / 2 liberaciones)
1. **Recaudando (Amarillo `#E69F00`):** La fundación crea la zona en el mapa. Cualquiera explora sin login ni wallet y aporta por unidades (ej. 1 juguete = `$30.000 COP`), con opción de propina voluntaria para sostenibilidad.
2. **En caja segura — Etapa 1 (Azul `#0D6E7A`):** Código: `resguardo`. Al completar la meta, la fundación sube la cotización del proveedor (sin gastar dinero propio) y se libera el **40% de anticipo** para separar el pedido.
3. **Impacto verificado — Etapa 2 (Verde `#1A7F4B`):** Se entregan los juguetes, se suben foto y factura a IPFS (protegiendo privacidad de menores, Ley 1581: sin rostros identificables de niños), el líder comunitario confirma en la app y se libera el **60% restante** (arquitectura lista para puente local COP/PSE/Bre-B vía VANK Anchor). Cualquier vecino del pueblo puede auditar por enlace de WhatsApp o código QR físico.

## 3. Identidad Visual Obligatoria ("Caribe Editorial Luminoso")
- **Fuente de verdad visual:** código React + `src/shared/styles/tokens.css`. **No hay `.pen` / pen.dev** — no crear ni editar archivos Pencil.
- **Paleta exacta (`src/shared/styles/tokens.css`):**
  - Fondo base: `#FAF6EF` (Arena de Playa)
  - Superficie tarjetas: `#FFFDF9` con borde `1px solid #E6DDD0`
  - Texto principal: `#1C1917` | Texto secundario: `#61584F`
  - Botón principal (CTA): `#D94E28` (Cayena / Terracota)
  - Estados: Recaudando `#E69F00` | En caja segura `#0D6E7A` | Verificado `#1A7F4B`
- **Tipografías:** `Bricolage Grotesque` (títulos) y `Plus Jakarta Sans` con `tabular-nums` (cuerpo y precios).
- **PROHIBICIONES ESTRICTAS:**
  - NO usar modo oscuro, estética Web3/DeFi, degradados neon ni dashboards con sidebar.
  - NO mostrar jerga técnica en pantallas públicas (`Wallet`, `Escrow`, `Blockchain`, `Hash`, `IPFS`, `Soroban`, `Gas`). Usar español ciudadano (`Cuenta de aporte`, `Caja segura por etapas`, `Etapa`, `Comprobar recibo público ↗`).

## 4. Dos clones, un remoto (no pisarse)

| Tool | Carpeta local | Rol |
|------|---------------|-----|
| **Cursor** | `...\Escritorio\Stellar hack` = worktree `dev` | Integración + feats 04/05 |
| **Cursor worktrees** | `C:\Users\Davil\farol-worktrees\feat-04` y `feat-05` | Trabajo aislado |
| **Antigravity** | `...\antigravity\scratch\Stellar_hack` | Feats 01/02 (mapa + panel en código) |

- Fuente de verdad: `https://github.com/turriago/Stellar_hack.git`
- Nunca editar la misma rama en Cursor y Antigravity a la vez.
- Antes de codear: `git pull`. Después: push a tu `feat/...`.

## 5. Arquitectura de carpetas y propiedad por rama
- `main`: Código estable para demo.
- `dev`: Rama de integración. Solo aquí se editan contratos compartidos y se hace merge.
- **Carpetas protegidas (`src/shared/**`):** Solo se editan en `dev`. Las ramas hijas solo las leen.
  - `src/shared/types/campaign.ts`
  - `src/shared/mocks/galapa.ts`
  - `src/shared/styles/tokens.css`

### División de tareas paralelas (Worktrees)
1. **`feat/01-mapa-atlantico` (Antigravity):** Solo edita `src/features/map/**`. Mapa Leaflet claro (`CartoDB Positron`), pines SVG con anillo de progreso, logo Farol y tarjeta resumida.
2. **`feat/02-panel-galapa` (Antigravity):** Solo edita `src/features/campaign-panel/**`. Ruta de 3 estaciones, grilla interactiva de 60 regalos, postales de evidencia con sello verde y QR para WhatsApp.
3. **`feat/03-flujo-aporte` (asignar a un solo tool):** Solo edita `src/features/donate-flow/**`. Selector por juguetes (`$30.000` / `$60.000`), propina voluntaria y barra de desglose.
4. **`feat/04-fundacion-veedor` (Cursor):** Solo edita `src/features/role-actions/**`. Selector de vista demo `[Ciudadano / Fundación / Veedor]`, carga de evidencia y aprobación de entrega.
5. **`feat/05-stellar-ipfs` (Cursor):** Solo edita `src/services/**`. Pinata (`ipfs.ts`) y Trustless Work / Stellar Testnet (`stellar.ts`) con **fallback mock** obligatorio para demo fluida.

## 6. Reglas de oro para los agentes
- Nunca modificar archivos fuera de la carpeta asignada a la rama actual.
- No tocar `package.json` ni `src/App.tsx` dentro de ramas hijas.
- Validar siempre con `pnpm tsc --noEmit` antes de hacer commit.
- Integrar a `dev` de a una feat (evitar merges simultáneos).
- Reglas Cursor: `.cursor/rules/farol-core.mdc` + `farol-ownership.mdc`.
