import { getServicesConfig, shouldUseFallback } from './config'
import type { IpfsUploadInput, IpfsUploadResult, ServiceResult } from './types'

function mockPublicId(input: IpfsUploadInput): string {
  const slug = input.fileName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 16)
  const stamp = Date.now().toString(36)
  return `bafyfarolmock${slug}${stamp}`.slice(0, 46)
}

function toResult(
  publicId: string,
  gatewayUrl: string,
  label: string,
  mode: ServiceResult<IpfsUploadResult>['mode'],
): ServiceResult<IpfsUploadResult> {
  return {
    ok: true,
    mode,
    data: {
      publicId,
      cid: publicId,
      gatewayUrl,
      url: gatewayUrl,
      label,
      uploadedAt: new Date().toISOString(),
    },
  }
}

async function uploadMock(input: IpfsUploadInput): Promise<ServiceResult<IpfsUploadResult>> {
  await new Promise((r) => setTimeout(r, 200))
  const publicId = mockPublicId(input)
  return toResult(
    publicId,
    `https://recibo.farol.demo/comprobar/${publicId}`,
    input.label,
    'fallback',
  )
}

/**
 * Publica un comprobante (foto/factura/cotización).
 * Intenta Pinata si hay JWT; si falla o no hay credenciales → fallback mock.
 */
export async function uploadEvidence(
  input: IpfsUploadInput,
): Promise<ServiceResult<IpfsUploadResult>> {
  const config = getServicesConfig()

  if (shouldUseFallback(config, Boolean(config.pinataJwt))) {
    return uploadMock(input)
  }

  try {
    const body = {
      pinataContent: {
        farol: true,
        label: input.label,
        fileName: input.fileName,
        content: input.content,
        uploadedAt: new Date().toISOString(),
      },
      pinataMetadata: {
        name: `farol-${input.fileName}`,
      },
    }

    const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.pinataJwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      return uploadMock(input)
    }

    const json = (await response.json()) as { IpfsHash?: string }
    const publicId = json.IpfsHash
    if (!publicId) {
      return uploadMock(input)
    }

    return toResult(
      publicId,
      `${config.pinataGateway}/${publicId}`,
      input.label,
      'live',
    )
  } catch {
    return uploadMock(input)
  }
}

/** Alias del brief: acepta File y devuelve { cid, url }. */
export async function uploadEvidenceToIpfs(
  file: File,
): Promise<ServiceResult<{ cid: string; url: string }>> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < Math.min(bytes.length, 4096); i += 1) {
    binary += String.fromCharCode(bytes[i]!)
  }
  const content =
    typeof btoa === 'function' ? btoa(binary) : `file:${file.name}:${file.size}`

  const result = await uploadEvidence({
    fileName: file.name,
    content,
    label: file.name,
  })

  if (!result.ok || !result.data) {
    return { ok: false, mode: result.mode, error: result.error ?? 'No se pudo publicar el comprobante.' }
  }

  return {
    ok: true,
    mode: result.mode,
    data: { cid: result.data.cid, url: result.data.url },
  }
}

/** Resuelve una URL ciudadana a partir de un id público ya conocido. */
export function receiptUrl(publicId: string): string {
  const config = getServicesConfig()
  if (publicId.startsWith('bafyfarolmock')) {
    return `https://recibo.farol.demo/comprobar/${publicId}`
  }
  return `${config.pinataGateway}/${publicId}`
}
