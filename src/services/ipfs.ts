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

async function uploadMock(input: IpfsUploadInput): Promise<ServiceResult<IpfsUploadResult>> {
  await new Promise((r) => setTimeout(r, 200))
  const publicId = mockPublicId(input)
  return {
    ok: true,
    mode: 'fallback',
    data: {
      publicId,
      gatewayUrl: `https://recibo.farol.demo/comprobar/${publicId}`,
      label: input.label,
      uploadedAt: new Date().toISOString(),
    },
  }
}

/**
 * Publica un comprobante (foto/factura/cotización).
 * Intenta Pinata si hay JWT; si falla o no hay credenciales → fallback mock.
 * Nunca expone jerga técnica al caller de UI: usa publicId + gatewayUrl.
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

    return {
      ok: true,
      mode: 'live',
      data: {
        publicId,
        gatewayUrl: `${config.pinataGateway}/${publicId}`,
        label: input.label,
        uploadedAt: new Date().toISOString(),
      },
    }
  } catch {
    return uploadMock(input)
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
