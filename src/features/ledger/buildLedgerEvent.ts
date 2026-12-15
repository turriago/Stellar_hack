import type { LedgerEvent, LedgerKind, LedgerMode } from '../../shared/types/ledger'

export function makeLedgerId(kind: LedgerKind): string {
  return `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function buildLedgerEvent(input: {
  campaignId: string
  kind: LedgerKind
  label: string
  amountCop?: number
  receiptRef: string
  txHash?: string
  explorerUrl?: string
  publicUrl?: string
  mode: LedgerMode
}): LedgerEvent {
  return {
    id: makeLedgerId(input.kind),
    campaignId: input.campaignId,
    kind: input.kind,
    label: input.label,
    amountCop: input.amountCop,
    receiptRef: input.receiptRef,
    txHash: input.txHash,
    explorerUrl: input.explorerUrl,
    publicUrl: input.publicUrl,
    at: new Date().toISOString(),
    mode: input.mode,
  }
}
