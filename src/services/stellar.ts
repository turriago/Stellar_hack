import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from '@stellar/stellar-sdk'
import {
  canSubmitDonationPayment,
  canSubmitTestnetPayment,
  getServicesConfig,
  shouldUseFallback,
  type ServicesConfig,
} from './config'
import { uploadEvidence } from './ipfs'
import type {
  DonationPaymentInput,
  DonationPaymentResult,
  EscrowReleaseInput,
  EscrowReleaseResult,
  ServiceResult,
} from './types'

function percentForStage(stage: EscrowReleaseInput['stage']): 40 | 60 {
  return stage === 1 ? 40 : 60
}

function mockTxHash(tag: string, campaignId: string): string {
  return `farol${tag}${campaignId.replace(/[^a-z0-9]/gi, '').slice(0, 12)}${Date.now().toString(36)}`
}

function explorerUrlFor(txHash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${txHash}`
}

function mockReceiptRef(kind: string, campaignId: string, txHash: string): string {
  return `caja-${campaignId}-${kind}-${txHash.slice(-8)}`
}

async function submitNativePayment(opts: {
  secret: string
  destination: string
  amount: string
  horizonUrl: string
}): Promise<{ txHash: string }> {
  const server = new Horizon.Server(opts.horizonUrl)
  const sourceKeys = Keypair.fromSecret(opts.secret)
  const account = await server.loadAccount(sourceKeys.publicKey())

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: opts.destination,
        asset: Asset.native(),
        amount: String(opts.amount),
      }),
    )
    .setTimeout(180)
    .build()

  tx.sign(sourceKeys)
  const submitted = await server.submitTransaction(tx)
  const txHash =
    typeof submitted.hash === 'string' && submitted.hash.length > 0
      ? submitted.hash
      : mockTxHash('pay', 'x')
  return { txHash }
}

function cajaDestination(config: ServicesConfig): string | undefined {
  if (config.stellarCajaPublic) return config.stellarCajaPublic
  if (config.stellarCajaSecret) {
    try {
      return Keypair.fromSecret(config.stellarCajaSecret).publicKey()
    } catch {
      return undefined
    }
  }
  return undefined
}

async function releaseMock(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  await new Promise((r) => setTimeout(r, 240))
  const txHash = mockTxHash(input.stage === 1 ? 'e1' : 'e2', input.campaignId)
  return {
    ok: true,
    mode: 'fallback',
    data: {
      campaignId: input.campaignId,
      stage: input.stage,
      percentReleased: percentForStage(input.stage),
      receiptRef: mockReceiptRef(
        input.stage === 1 ? 'anticipo' : 'cierre',
        input.campaignId,
        txHash,
      ),
      txHash,
      explorerUrl: explorerUrlFor(txHash),
      releasedAt: new Date().toISOString(),
    },
  }
}

async function releaseLivePayment(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  const config = getServicesConfig()
  const secret = config.stellarCajaSecret
  const destination = config.stellarFundacionPublic
  if (!secret || !destination) {
    return releaseMock(input)
  }

  const amount =
    input.stage === 1 ? config.stellarAmount40 : config.stellarAmount60

  try {
    const { txHash } = await submitNativePayment({
      secret,
      destination,
      amount,
      horizonUrl: config.stellarHorizonUrl,
    })

    return {
      ok: true,
      mode: 'live',
      data: {
        campaignId: input.campaignId,
        stage: input.stage,
        percentReleased: percentForStage(input.stage),
        receiptRef: mockReceiptRef(
          input.stage === 1 ? 'anticipo' : 'cierre',
          input.campaignId,
          txHash,
        ),
        txHash,
        explorerUrl: explorerUrlFor(txHash),
        releasedAt: new Date().toISOString(),
      },
    }
  } catch (err) {
    console.warn('[farol] pago liberación testnet falló → mock', err)
    return releaseMock(input)
  }
}

/**
 * Libera una etapa de la caja segura (40% o 60%).
 * Preferencia: pago testnet Caja→Fundación; si no → Trustless Work; si no → mock.
 */
export async function releaseEscrowStage(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  const config = getServicesConfig()

  if (canSubmitTestnetPayment(config)) {
    return releaseLivePayment(input)
  }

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

    const txHash =
      json.txHash ?? json.txId ?? mockTxHash('tw', input.campaignId)

    return {
      ok: true,
      mode: 'live',
      data: {
        campaignId: input.campaignId,
        stage: input.stage,
        percentReleased: percentForStage(input.stage),
        receiptRef:
          json.receiptRef ??
          mockReceiptRef('liberacion', input.campaignId, txHash),
        txHash,
        explorerUrl: explorerUrlFor(txHash),
        releasedAt: new Date().toISOString(),
      },
    }
  } catch {
    return releaseMock(input)
  }
}

async function donationMock(
  input: DonationPaymentInput,
  amountXlm: string,
): Promise<ServiceResult<DonationPaymentResult>> {
  await new Promise((r) => setTimeout(r, 200))
  const txHash = mockTxHash('ap', input.campaignId)
  return {
    ok: true,
    mode: 'fallback',
    data: {
      campaignId: input.campaignId,
      receiptRef: mockReceiptRef('aporte', input.campaignId, txHash),
      txHash,
      explorerUrl: explorerUrlFor(txHash),
      amountXlm,
      releasedAt: new Date().toISOString(),
    },
  }
}

/**
 * Aporte ciudadano: Público → Caja (XLM de prueba).
 * Si no hay secreta de público → mock (la UI no se rompe).
 */
export async function recordDonationPayment(
  input: DonationPaymentInput,
): Promise<ServiceResult<DonationPaymentResult>> {
  const config = getServicesConfig()
  const amountXlm = config.stellarAmountAporte

  if (!canSubmitDonationPayment(config)) {
    return donationMock(input, amountXlm)
  }

  const secret = config.stellarPublicoSecret!
  const destination = cajaDestination(config)
  if (!destination) {
    return donationMock(input, amountXlm)
  }

  try {
    const { txHash } = await submitNativePayment({
      secret,
      destination,
      amount: amountXlm,
      horizonUrl: config.stellarHorizonUrl,
    })

    return {
      ok: true,
      mode: 'live',
      data: {
        campaignId: input.campaignId,
        receiptRef: mockReceiptRef('aporte', input.campaignId, txHash),
        txHash,
        explorerUrl: explorerUrlFor(txHash),
        amountXlm,
        releasedAt: new Date().toISOString(),
      },
    }
  } catch (err) {
    console.warn('[farol] aporte testnet falló → mock', err)
    return donationMock(input, amountXlm)
  }
}

export async function fundCampaignZone(
  campaignId: string,
): Promise<ServiceResult<EscrowReleaseResult>> {
  return releaseMock({ campaignId, stage: 1, amountUsdc: 0 })
}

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

export async function approveAndReleaseMilestone(
  input: EscrowReleaseInput,
): Promise<ServiceResult<EscrowReleaseResult>> {
  return releaseEscrowStage(input)
}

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

export function isTestnetPaymentConfigured(): boolean {
  return canSubmitTestnetPayment(getServicesConfig())
}

export function isDonationPaymentConfigured(): boolean {
  return canSubmitDonationPayment(getServicesConfig())
}

/** Resumen ciudadano del modo de red (sin jerga). */
export function getCajaNetworkMode(): {
  liberacionesLive: boolean
  aportesLive: boolean
  label: string
} {
  const config = getServicesConfig()
  const liberacionesLive = canSubmitTestnetPayment(config)
  const aportesLive = canSubmitDonationPayment(config)
  let label = 'Simulación estable'
  if (liberacionesLive && aportesLive) label = 'Caja en red de pruebas'
  else if (liberacionesLive) label = 'Liberaciones en red · aportes simulados'
  else if (aportesLive) label = 'Aportes en red · liberaciones simuladas'
  return { liberacionesLive, aportesLive, label }
}
