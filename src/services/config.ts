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
}

function env(key: string): string | undefined {
  try {
    const value = (import.meta as ImportMeta & { env?: Record<string, string> }).env?.[key]
    return value && value.length > 0 ? value : undefined
  } catch {
    return undefined
  }
}

export function getServicesConfig(): ServicesConfig {
  return {
    pinataJwt: env('VITE_PINATA_JWT'),
    pinataGateway: env('VITE_PINATA_GATEWAY') ?? 'https://gateway.pinata.cloud/ipfs',
    stellarHorizonUrl: env('VITE_STELLAR_HORIZON_URL') ?? 'https://horizon-testnet.stellar.org',
    trustlessWorkApi: env('VITE_TRUSTLESS_WORK_API'),
    forceFallback: env('VITE_SERVICES_FALLBACK') === 'true',
  }
}

export function shouldUseFallback(config: ServicesConfig, hasCredential: boolean): boolean {
  return config.forceFallback || !hasCredential
}
