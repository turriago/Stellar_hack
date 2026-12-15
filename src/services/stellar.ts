import { getServicesConfig, shouldUseFallback } from './config'
import type { EscrowReleaseInput, EscrowReleaseResult, ServiceResult } from './types'

function percentForStage(stage: EscrowReleaseInput['stage']): 40 | 60 {
  return stage === 1 ? 40 : 60
}

function mockReceiptRef(input: EscrowReleaseInput): string {
  const stageTag = input.stage === 1 ? 'anticipo' : 'cierre'
  return `caja-${input.campaignId}-${stageTag}-${Date.now().toString(36)}`
}

async function releaseMock(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  await new Promise((r) => setTimeout(r, 240))
  return {
    ok: true,
    mode: 'fallback',
    data: {
      campaignId: input.campaignId,
      stage: input.stage,
      percentReleased: percentForStage(input.stage),
      receiptRef: mockReceiptRef(input),
      releasedAt: new Date().toISOString(),
    },
  }
}

/**
 * Libera una etapa de la caja segura (40% o 60%).
 * Si hay API Trustless Work / credenciales, intenta live; si no → fallback.
 * Pensado para VANK Anchor / puente COP más adelante sin cambiar la firma.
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
    }

    return {
      ok: true,
      mode: 'live',
      data: {
        campaignId: input.campaignId,
        stage: input.stage,
        percentReleased: percentForStage(input.stage),
        receiptRef: json.receiptRef ?? json.txId ?? mockReceiptRef(input),
        releasedAt: new Date().toISOString(),
      },
    }
  } catch {
    return releaseMock(input)
  }
}

/** Ping liviano a Horizon testnet; útil para saber si hay red (no bloquea la demo). */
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
