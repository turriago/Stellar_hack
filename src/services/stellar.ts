import { getServicesConfig, shouldUseFallback } from './config'
import { uploadEvidence } from './ipfs'
import type { EscrowReleaseInput, EscrowReleaseResult, ServiceResult } from './types'

function percentForStage(stage: EscrowReleaseInput['stage']): 40 | 60 {
  return stage === 1 ? 40 : 60
}

function mockTxHash(input: EscrowReleaseInput): string {
  const stageTag = input.stage === 1 ? 'e1' : 'e2'
  return `farol${stageTag}${input.campaignId.replace(/[^a-z0-9]/gi, '').slice(0, 12)}${Date.now().toString(36)}`
}

function explorerUrlFor(txHash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${txHash}`
}

function mockReceiptRef(input: EscrowReleaseInput, txHash: string): string {
  const stageTag = input.stage === 1 ? 'anticipo' : 'cierre'
  return `caja-${input.campaignId}-${stageTag}-${txHash.slice(-8)}`
}

async function releaseMock(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  await new Promise((r) => setTimeout(r, 240))
  const txHash = mockTxHash(input)
  return {
    ok: true,
    mode: 'fallback',
    data: {
      campaignId: input.campaignId,
      stage: input.stage,
      percentReleased: percentForStage(input.stage),
      receiptRef: mockReceiptRef(input, txHash),
      txHash,
      explorerUrl: explorerUrlFor(txHash),
      releasedAt: new Date().toISOString(),
    },
  }
}

/**
 * Libera una etapa de la caja segura (40% o 60%).
 * Si hay API Trustless Work / credenciales, intenta live; si no → fallback.
 */
export async function releaseEscrowStage(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  const config = getServicesConfig()
  const hasLive = Boolean(config.trustlessWorkApi)

  if (shouldUseFallback(config, hasLive)) {
    return releaseMock(input)
  }

  try {
    const response = await fetch(`${config.trustlessWorkApi}/escrow/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        campaignId: input.campaignId,
        stage: input.stage,
        amountUsdc: input.amountUsdc,
        network: 'testnet',
      }),
    })

    if (!response.ok) {
      return releaseMock(input)
    }

    const json = (await response.json()) as {
      receiptRef?: string
      txId?: string
      txHash?: string
    }

    const txHash = json.txHash ?? json.txId ?? mockTxHash(input)

    return {
      ok: true,
      mode: 'live',
      data: {
        campaignId: input.campaignId,
        stage: input.stage,
        percentReleased: percentForStage(input.stage),
        receiptRef: json.receiptRef ?? mockReceiptRef(input, txHash),
        txHash,
        explorerUrl: explorerUrlFor(txHash),
        releasedAt: new Date().toISOString(),
      },
    }
  } catch {
    return releaseMock(input)
  }
}

/** Alias brief: abrir / fondear la zona (etapa 0 conceptual → listo para aportes). */
export async function fundCampaignZone(
  campaignId: string,
): Promise<ServiceResult<EscrowReleaseResult>> {
  return releaseMock({ campaignId, stage: 1, amountUsdc: 0 })
}

/** Alias brief: sellar evidencia de hito antes de liberar. */
export async function submitMilestoneEvidence(input: {
  campaignId: string
  stage: EscrowReleaseInput['stage']
  label: string
  content?: string
}): Promise<ServiceResult<{ cid: string; url: string }>> {
  const uploaded = await uploadEvidence({
    fileName: `${input.campaignId}-etapa-${input.stage}.json`,
    content: input.content ?? JSON.stringify(input),
    label: input.label,
  })
  if (!uploaded.ok || !uploaded.data) {
    return {
      ok: false,
      mode: uploaded.mode,
      error: uploaded.error ?? 'No se pudo sellar la evidencia.',
    }
  }
  return {
    ok: true,
    mode: uploaded.mode,
    data: { cid: uploaded.data.cid, url: uploaded.data.url },
  }
}

/** Alias brief: veedor aprueba y libera etapa. */
export async function approveAndReleaseMilestone(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  return releaseEscrowStage(input)
}

/** Ping liviano a Horizon testnet; no bloquea la demo. */
export async function checkStellarReachable(): Promise<boolean> {
  const config = getServicesConfig()
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    const response = await fetch(`${config.stellarHorizonUrl}/`, {
      signal: controller.signal,
    })
    clearTimeout(timer)
    return response.ok
  } catch {
    return false
  }
}
