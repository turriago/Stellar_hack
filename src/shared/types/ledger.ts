export type LedgerMode = 'live' | 'fallback'

export type LedgerKind =
  | 'aporte'
  | 'liberacion_40'
  | 'evidencia'
  | 'liberacion_60'
  | 'inconsistencia'

export interface LedgerEvent {
  id: string
  campaignId: string
  kind: LedgerKind
  /** Texto ciudadano para la bitácora. */
  label: string
  amountCop?: number
  receiptRef: string
  txHash?: string
  explorerUrl?: string
  publicUrl?: string
  at: string
  mode: LedgerMode
}

export const LEDGER_KIND_LABEL: Record<LedgerKind, string> = {
  aporte: 'Aporte a la caja',
  liberacion_40: 'Etapa 1 · Anticipo 40%',
  evidencia: 'Evidencia sellada',
  liberacion_60: 'Etapa 2 · Liberación 60%',
  inconsistencia: 'Inconsistencia reportada',
}
