import type {
  Campaign,
  CampaignStatus,
  Evidence,
  EvidenceKind,
} from '../../shared/types/campaign'

const STATUS_LABEL: Record<CampaignStatus, string> = {
  recaudando: 'Recaudando',
  resguardo: 'En caja segura',
  verificado: 'Impacto verificado',
}

export function statusLabel(status: CampaignStatus, kind?: Campaign['kind']): string {
  if (kind === 'labor' && status === 'recaudando') return 'Nueva labor'
  return STATUS_LABEL[status]
}

export interface CreateLaborZoneInput {
  title: string
  municipality: string
  neighborhood: string
  itemLabel: string
  itemTarget: number
  goalCop: number
  coordinates: { lat: number; lng: number }
}

/** Fundación: anuncia una zona de labor sin mover campañas existentes. */
export function createLaborZone(input: CreateLaborZoneInput): Campaign {
  const stamp = Date.now().toString(36)
  const id = `labor-${stamp}`
  return {
    id,
    title: input.title.trim() || 'Labor comunitaria',
    municipality: input.municipality.trim() || 'Atlántico',
    neighborhood: input.neighborhood.trim() || 'Zona marcada',
    itemLabel: input.itemLabel.trim() || 'unidades',
    itemCurrent: 0,
    itemTarget: Math.max(1, input.itemTarget),
    goalCop: Math.max(0, input.goalCop),
    raisedCop: 0,
    status: 'recaudando',
    kind: 'labor',
    milestones: [
      {
        id: `${id}-m1`,
        label: 'Cotización',
        percent: 40,
        completed: false,
        evidence: [],
      },
      {
        id: `${id}-m2`,
        label: 'Entrega',
        percent: 60,
        completed: false,
        evidence: [],
      },
    ],
    coordinates: {
      lat: input.coordinates.lat,
      lng: input.coordinates.lng,
    },
  }
}

export function cloneCampaign(campaign: Campaign): Campaign {
  return structuredClone(campaign)
}

export function formatCop(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount)
}

function makeEvidenceId(prefix: string): string {
  return `${prefix}-${Date.now()}`
}

/** Fundación: adjunta cotización y pasa a caja segura (libera etapa 1 / 40%). */
export function attachQuote(
  campaign: Campaign,
  quoteUrl: string,
  label = 'Cotización del proveedor',
): Campaign {
  const next = cloneCampaign(campaign)
  const milestone = next.milestones[0]
  if (!milestone) return next

  const evidence: Evidence = {
    id: makeEvidenceId('cotizacion'),
    kind: 'factura',
    label,
    url: quoteUrl,
  }

  milestone.evidence = [evidence, ...milestone.evidence.filter((e) => e.label !== label)]
  milestone.completed = true

  if (next.raisedCop >= next.goalCop || next.itemCurrent >= next.itemTarget) {
    next.status = 'resguardo'
  }

  return next
}

/** Fundación: sube foto o factura de entrega (sin confirmar aún). */
export function attachDeliveryEvidence(
  campaign: Campaign,
  kind: EvidenceKind,
  url: string,
  label: string,
): Campaign {
  const next = cloneCampaign(campaign)
  const milestone = next.milestones[1] ?? next.milestones.at(-1)
  if (!milestone) return next

  const evidence: Evidence = {
    id: makeEvidenceId(kind),
    kind,
    label,
    url,
  }

  const withoutSameLabel = milestone.evidence.filter((e) => e.label !== label)
  milestone.evidence = [...withoutSameLabel, evidence]
  return next
}

function hasDeliveryBundle(campaign: Campaign): boolean {
  const milestone = campaign.milestones[1] ?? campaign.milestones.at(-1)
  if (!milestone) return false
  const hasFoto = milestone.evidence.some((e) => e.kind === 'foto')
  const hasFactura = milestone.evidence.some((e) => e.kind === 'factura')
  return hasFoto && hasFactura
}

/** Veedor: confirma entrega → libera etapa 2 / 60% y marca verificado. */
export function approveDelivery(campaign: Campaign): { campaign: Campaign; ok: boolean; reason?: string } {
  if (campaign.status === 'verificado') {
    return { campaign, ok: false, reason: 'Esta campaña ya está verificada.' }
  }

  if (campaign.status !== 'resguardo') {
    return {
      campaign,
      ok: false,
      reason: 'Solo se puede confirmar cuando la campaña está en caja segura.',
    }
  }

  if (!hasDeliveryBundle(campaign)) {
    return {
      campaign,
      ok: false,
      reason: 'Faltan la foto de entrega y la factura antes de confirmar.',
    }
  }

  const next = cloneCampaign(campaign)
  const milestone = next.milestones[1] ?? next.milestones.at(-1)
  if (milestone) milestone.completed = true
  next.status = 'verificado'
  return { campaign: next, ok: true }
}

export function canApprove(campaign: Campaign): boolean {
  return campaign.status === 'resguardo' && hasDeliveryBundle(campaign)
}

/** Solo registra el reporte en UI; no altera la caja segura. */
export function reportInconsistency(campaign: Campaign): {
  campaign: Campaign
  message: string
} {
  const veedor = campaign.veedorName ?? 'El veedor'
  return {
    campaign: cloneCampaign(campaign),
    message: `${veedor} reportó una inconsistencia. La caja segura permanece retenida hasta nueva revisión.`,
  }
}
