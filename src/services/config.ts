/**
 * Config de servicios Farol.
 * Sin secretos en el repo: lee import.meta.env si existen; si no, modo fallback.
 */

export interface ServicesConfig {
  pinataJwt: string | undefined
  pinataGateway: string
  stellarHorizonUrl: string
  trustlessWorkApi: string | undefined
  /** Forzar mock aunque haya credenciales (demo / jueces offline). */
  forceFallback: boolean
  stellarCajaPublic: string | undefined
  stellarCajaSecret: string | undefined
  stellarFundacionPublic: string | undefined
  stellarPublicoPublic: string | undefined
  stellarPublicoSecret: string | undefined
  stellarAmount40: string
  stellarAmount60: string
  stellarAmountAporte: string
}

function env(key: string): string | undefined {
  try {
    const value = (import.meta as ImportMeta & { env?: Record<string, string> })
      .env?.[key]
    return value && value.length > 0 ? value : undefined
  } catch {
    return undefined
  }
}

export function getServicesConfig(): ServicesConfig {
  return {
    pinataJwt: env('VITE_PINATA_JWT'),
    pinataGateway:
      env('VITE_PINATA_GATEWAY') ?? 'https://gateway.pinata.cloud/ipfs',
    stellarHorizonUrl:
      env('VITE_STELLAR_HORIZON_URL') ?? 'https://horizon-testnet.stellar.org',
    trustlessWorkApi: env('VITE_TRUSTLESS_WORK_API'),
    forceFallback: env('VITE_SERVICES_FALLBACK') === 'true',
    stellarCajaPublic: env('VITE_STELLAR_CAJA_PUBLIC'),
    stellarCajaSecret: env('VITE_STELLAR_CAJA_SECRET'),
    stellarFundacionPublic: env('VITE_STELLAR_FUNDACION_PUBLIC'),
    stellarPublicoPublic: env('VITE_STELLAR_PUBLICO_PUBLIC'),
    stellarPublicoSecret: env('VITE_STELLAR_PUBLICO_SECRET'),
    stellarAmount40: env('VITE_STELLAR_AMOUNT_40') ?? '100',
    stellarAmount60: env('VITE_STELLAR_AMOUNT_60') ?? '150',
    stellarAmountAporte: env('VITE_STELLAR_AMOUNT_APORTE') ?? '10',
  }
}

export function shouldUseFallback(
  config: ServicesConfig,
  hasCredential: boolean,
): boolean {
  return config.forceFallback || !hasCredential
}

/** Liberaciones 40/60: Caja → Fundación. */
export function canSubmitTestnetPayment(config: ServicesConfig): boolean {
  return Boolean(
    config.stellarCajaSecret &&
      config.stellarFundacionPublic &&
      !config.forceFallback,
  )
}

/** Aportes: Público → Caja. */
export function canSubmitDonationPayment(config: ServicesConfig): boolean {
  return Boolean(
    config.stellarPublicoSecret &&
      (config.stellarCajaPublic || config.stellarCajaSecret) &&
      !config.forceFallback,
  )
}
