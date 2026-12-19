# Simulación Stellar en Farol

Guía paso a paso para entender y practicar la simulación con **varias wallets (testnet)** y cómo eso se refleja en las **interfaces** de Farol (Público / Fundación / Veedor).

> **Regla de UI:** en pantalla ciudadana nunca digas Wallet, Escrow, Blockchain, Hash, IPFS, Soroban, Gas ni Stellar. Habla de *caja segura*, *recibo*, *anticipo*, *bitácora*, *comprobar*.

---

## 1. Qué estamos haciendo (en una frase)

Farol es una **caja segura por etapas**:

1. La gente mete aportes  
2. Se libera el **40%** (anticipo, con cotización revisada)  
3. El veedor libera el **60%** (cierre, con foto + factura)

Stellar es la red donde esos movimientos pueden registrarse.  
Las **wallets** son las cuentas que firman.  
Las **interfaces** de Farol son la cara cívica: no muestran jerga tech.

---

## 2. Tres capas (no las mezcles)

| Capa | Qué es | Dónde |
|---|---|---|
| **A. Laboratorio Stellar** | Aprender: crear cuentas, fondear, ver transacciones | [Stellar Lab](https://laboratory.stellar.org/) · Red de pruebas |
| **B. Servicios Farol** | Código que libera 40% / 60% (mock o live) | `src/services/stellar.ts` |
| **C. Interfaces** | Público / Fundación / Veedor | `src/features/actor-worlds/` |

Hoy **B** suele usar **mock** (`mode: 'fallback'`) si no hay `VITE_TRUSTLESS_WORK_API`. Eso está bien para la demo visual. El Lab sirve para entender qué pasaría “de verdad”.

Config relevante: `src/services/config.ts`

- `VITE_STELLAR_HORIZON_URL` (default: Horizon testnet)  
- `VITE_TRUSTLESS_WORK_API` (si existe → intenta live)  
- `VITE_SERVICES_FALLBACK=true` fuerza mock  

---

## 3. Wallets = roles de Farol

| Wallet (cuenta testnet) | Rol Farol | Qué hace |
|---|---|---|
| **W1 · Caja** | Caja segura | Guarda el dinero de la campaña |
| **W2 · Público** | Ciudadano | “Aporta” (envía a la caja) |
| **W3 · Fundación** | Fundación | Pide / recibe el **40%** |
| **W4 · Veedor** | Veedor | Autoriza el **60%** (la fundación no lo libera sola) |

Para el primer ensayo bastan **2–3** cuentas (Caja + Fundación + Veedor). El aporte público puede seguir en mock.

**Nunca** subas claves secretas a Git ni las muestres en la UI.

---

## 4. Paso a paso en el Laboratorio (testnet)

Solo **Red de pruebas**. Nunca mainnet.

### Paso 1 — Crear cuentas

1. Abre el Lab en testnet  
2. **Cuenta → Crear par de claves**  
3. Guarda en un bloc local (no en el repo):

   - **Pública** = dirección (se puede mirar en el explorador)  
   - **Secreta** = solo para firmar  

Repite para W1, W2, W3… y etiquétalas.

### Paso 2 — Fondear (Friendbot)

**Cuenta del fondo**: pega la clave pública → XLM de prueba.  
Sin XLM no hay fees ni operaciones.

### Paso 3 — Construir una transacción (mentalmente Farol)

En **Construir una transacción** practicas lo que después hará el código:

| Movimiento Farol | En Stellar (idea) |
|---|---|
| Aporte del público | W2 → W1 (caja) |
| Anticipo 40% | W1 → W3 (fundación) |
| Remanente 60% | W1 → W3 **solo tras OK veedor** |

Al inicio puedes simular el “candado del veedor” como dos pagos separados que **tú** disparas en el orden correcto (después: escrow / Trustless Work / multi-firma).

### Paso 4 — Ver el resultado

Copia el hash de la tx → ábrelo en  
[Stellar Expert · testnet](https://stellar.expert/explorer/testnet).

En el código Farol eso corresponde a `explorerUrl` (hoy puede ser mock; en live sería el hash real).

> Freighter / “Conectar billetera” es opcional al principio. El Lab permite crear y firmar sin extensión.

---

## 5. Cómo se conecta a las interfaces

### Flujo que ya dispara la app

`App.tsx` → `src/services/stellar.ts`

```text
Público confirma aporte
  → uploadEvidence + ledger (recibo)

Fundación pide liberación 40% (cotización aprobada)
  → releaseEscrowStage(stage: 1)
  → ledger anticipo

Fundación envía foto + factura
  → submitMilestoneEvidence
  → handoff (NO libera 60%)

Veedor confirma acta
  → approveAndReleaseMilestone(stage: 2)
  → ledger 60%

Veedor retiene
  → ledger inconsistencia (sin release)
```

### Qué debe verse (ciudadano)

| Acción en UI | Función | Copy / pantalla |
|---|---|---|
| Confirmar aporte | `uploadEvidence` + ledger | Recibo / bitácora |
| Pedir liberación 40% | `releaseEscrowStage(1)` | Anticipo liberado (ej. $720.000) |
| Enviar foto + factura | `submitMilestoneEvidence` | Enviado al veedor |
| Confirmar acta | `approveAndReleaseMilestone(2)` | 60% liberado |
| Retener | solo ledger | 60% retenido · fundación corrige |

Opcional: botón **Comprobar** que abre el explorador. El hash no se lee en voz alta en el pitch.

---

## 6. Plan por fases

### Fase 0 — Ya existe

Mock: las pantallas cambian de estado; el ledger guarda `receiptRef` / `txHash` inventados (`mode: 'fallback'`).

### Fase 1 — Entender (Lab)

1. Crear 2–3 cuentas + Friendbot  
2. Una transferencia simple (ej. aporte o anticipo)  
3. Anotar: de quién → a quién → cuánto → hash  

### Fase 2 — Enlazar a la UI

Cuando un CTA llame a Stellar (mock rico o live):

- Guardar `receiptRef`, `explorerUrl`, `percentReleased`  
- Pintar en Anticipo / Liberar / Recibo textos ciudadanos  
- Chip o link “Comprobar movimiento”  

### Fase 3 — Multi-wallet en la demo

- Cambiar de rol en Farol = “ponerse el sombrero” de esa wallet  
- En el pitch no hace falta que el público conecte Freighter; tú operas testnet o mock controlado  

### Fase 4 — Producto en red (testnet desde Farol)

Circuito completo sin abrir el Lab:

| Acción UI | Movimiento testnet |
|---|---|
| Confirmar aporte | Público → Caja (`AMOUNT_aporte`) |
| Pedir liberación 40% | Caja → Fundación (`amount_40`) |
| Confirmar acta (veedor) | Caja → Fundación (`amount_60`) |

1. Configura `.env.local` (ver `.env.example`): Caja + Fundación + Público.
2. Reinicia `pnpm dev`.
3. En el gate verás el badge **En red** / **Demo**.
4. Recorre: aporte → cotiza → 40% → entrega → veedor 60%.
5. Tras cada liberación aparece **Comprobar movimiento** (Expert).

Sin secretas → mock automático. Con `VITE_SERVICES_FALLBACK=true` fuerza mock.

**Seguridad:** secretas en `VITE_*` = solo demo local. Nunca mainnet ni Git.

**Aún no es “escrow bancario”:** son pagos nativos por etapas (suficiente para pitch). Plus futuro: Trustless Work / Soroban / USDC.

---

## 7. Errores típicos

1. Mostrar secret keys en pantalla  
2. Usar mainnet  
3. Creer que el Lab “es” Farol (Lab = banco de pruebas; Farol = cara cívica)  
4. Liberar el 60% desde Fundación (solo Veedor)  
5. Subir `.env` con secretos a Git  
6. Meter jerga Stellar en la UI  

---

## 8. Checklist rápido

- [ ] Lab en **testnet**  
- [ ] 3 cuentas etiquetadas: Caja · Fundación · Veedor (+ Público si aplica)  
- [ ] Friendbot en cada una  
- [ ] 1 pago de prueba visto en Stellar Expert  
- [ ] Flujo Farol UI: aporte → meta/cotiza → 40% → entrega → acta → 60% (o retener)  
- [ ] Bitácora / recibos en lenguaje ciudadano  

---

## 9. Archivos clave en el repo

| Archivo | Rol |
|---|---|
| `src/services/stellar.ts` | Mock + intento live de liberaciones |
| `src/services/config.ts` | Env / fallback |
| `src/services/types.ts` | `EscrowStage` 1=40%, 2=60% |
| `src/App.tsx` | Enlaza CTAs de actores → servicios + ledger |
| `src/features/actor-worlds/*` | Interfaces por actor |
| `src/shared/mocks/galapa.ts` | Demo Galapa (60 juguetes / $1.800.000) |

---

## 10. Guion demo (3 minutos)

1. **Público:** aporte → recibo en bitácora  
2. **Fundación:** meta → cotiza (revisión) → pedir 40% → anticipo  
3. **Fundación:** foto + factura → handoff  
4. **Veedor:** acta → liberar 60% **o** retener con motivo  
5. (Opcional) Abrir **Comprobar** / Expert con el movimiento de testnet  

Si en el pitch falla la red: el mock ya cuenta la historia completa.
