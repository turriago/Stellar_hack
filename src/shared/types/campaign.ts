export type Role = 'ciudadano' | 'fundacion' | 'veedor'

export type CampaignStatus = 'recaudando' | 'resguardo' | 'verificado'

export type EvidenceKind = 'foto' | 'factura'

export interface Evidence {
  id: string
  kind: EvidenceKind
  label: string
  url: string
}

export interface Milestone {
  id: string
  label: string
  percent: number
  completed: boolean
  evidence: Evidence[]
}

export interface Campaign {
  id: string
  title: string
  municipality: string
  neighborhood: string
  itemLabel: string
  itemCurrent: number
  itemTarget: number
  goalCop: number
  raisedCop: number
  status: CampaignStatus
  /** Líder comunitario que valida la entrega (ej. Doña Rosa). */
  veedorName?: string
  milestones: Milestone[]
  coordinates: {
    lat: number
    lng: number
  }
}
