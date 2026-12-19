export type ServiceMode = 'live' | 'fallback'

export interface ServiceResult<T> {
  ok: boolean
  mode: ServiceMode
  data?: T
  error?: string
}

export interface IpfsUploadInput {
  /** Nombre amigable del archivo (ciudadano). */
  fileName: string
  /** Contenido en texto o base64; en demo puede ser un marcador. */
  content: string
  /** Etiqueta ciudadana: foto, factura, cotización. */
  label: string
}

export interface IpfsUploadResult {
  /** Identificador público estable (CID real o mock). */
  publicId: string
  /** Alias ciudadano del id público. */
  cid: string
  /** URL para “Comprobar recibo público”. */
  gatewayUrl: string
  /** Alias de gatewayUrl. */
  url: string
  label: string
  uploadedAt: string
}

export type EscrowStage = 1 | 2

export interface EscrowReleaseInput {
  campaignId: string
  /** 1 = 40% anticipo, 2 = 60% restante */
  stage: EscrowStage
  amountUsdc?: number
}

export interface EscrowReleaseResult {
  campaignId: string
  stage: EscrowStage
  percentReleased: 40 | 60
  /** Referencia ciudadana del movimiento en la caja segura. */
  receiptRef: string
  /** Hash / id de movimiento (mock o live). */
  txHash: string
  /** Visor público testnet. */
  explorerUrl: string
  releasedAt: string
}

export interface DonationPaymentInput {
  campaignId: string
  /** Unidades aportadas (solo para etiqueta / mock). */
  itemsCount: number
  amountCop: number
}

export interface DonationPaymentResult {
  campaignId: string
  receiptRef: string
  txHash: string
  explorerUrl: string
  amountXlm: string
  releasedAt: string
}
