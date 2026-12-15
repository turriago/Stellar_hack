import React, { useState } from 'react'
import type { Campaign } from '../../shared/types/campaign'
import { CampaignTimeline } from './CampaignTimeline'
import { WhatsAppQrModal } from './WhatsAppQrModal'
import '../../shared/styles/atlas.css'

export interface CampaignPanelProps {
  campaign: Campaign
  shareUrl?: string
  onBack?: () => void
  onDonateClick?: (campaign: Campaign) => void
  onInspectReceipt?: (url: string) => void
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')} COP`

const INK = {
  recaudando: '#E69F00',
  resguardo: '#0D6E7A',
  verificado: '#1A7F4B',
} as const

export const CampaignPanel: React.FC<CampaignPanelProps> = ({
  campaign,
  shareUrl = typeof window !== 'undefined'
    ? window.location.href
    : 'https://farol.atlantico.co',
  onBack,
  onDonateClick,
  onInspectReceipt,
}) => {
  const [showQrModal, setShowQrModal] = useState(false)

  const pct = Math.min(
    100,
    Math.round((campaign.raisedCop / Math.max(1, campaign.goalCop)) * 100),
  )
  const ink = INK[campaign.status]
  const allEvidence = campaign.milestones.flatMap((m) => m.evidence)
  const photo = allEvidence.find((e) => e.kind === 'foto')
  const docs = allEvidence.filter((e) => e.kind !== 'foto')

  const statusLine =
    campaign.status === 'verificado'
      ? 'Verificado en territorio'
      : campaign.status === 'resguardo'
        ? 'En caja segura'
        : `Recaudando · ${pct}%`

  return (
    <div
      className="atlas-detail"
      style={{ ['--atlas-ink' as string]: ink }}
    >
      <div
        className="atlas-detail__hero"
        style={{
          backgroundImage: photo
            ? `url(${photo.url})`
            : undefined,
          backgroundColor: photo ? undefined : '#2a2420',
        }}
      />

      <div className="atlas-detail__body">
        <button type="button" className="atlas-link" onClick={onBack}>
          ← Mapa
        </button>

        <p className="atlas-kicker" style={{ marginTop: '1rem', color: ink }}>
          {campaign.municipality} · {campaign.neighborhood} · {statusLine}
        </p>
        <h1 className="atlas-title">{campaign.title}</h1>
        <p className="atlas-meta">
          Caja segura por etapas: anticipo 40% con cotización, 60% cuando el
          veedor confirma la entrega.
        </p>

        <div className="atlas-inkbar" style={{ marginTop: '1.1rem' }}>
          <span style={{ width: `${pct}%`, background: ink }} />
        </div>
        <div className="atlas-stats">
          <span>
            {campaign.itemCurrent} / {campaign.itemTarget} {campaign.itemLabel}
          </span>
          <span>
            {formatCop(campaign.raisedCop)} / {formatCop(campaign.goalCop)}
          </span>
        </div>

        <div className="atlas-actions">
          <button
            type="button"
            className="civic-btn civic-btn--block"
            onClick={() => onDonateClick?.(campaign)}
          >
            Aportar a {campaign.municipality}
          </button>
          <button
            type="button"
            className="atlas-link"
            onClick={() => setShowQrModal(true)}
          >
            Compartir por WhatsApp
          </button>
        </div>

        <div style={{ marginTop: '1.75rem' }}>
          <CampaignTimeline campaign={campaign} />
        </div>

        {docs.length > 0 || photo ? (
          <section style={{ marginTop: '1.5rem' }}>
            <p className="atlas-kicker">Evidencias</p>
            <ul
              style={{
                listStyle: 'none',
                margin: '0.75rem 0 0',
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              {photo ? (
                <li>
                  <button
                    type="button"
                    className="atlas-link"
                    onClick={() => onInspectReceipt?.(photo.url)}
                  >
                    Foto de entrega →
                  </button>
                </li>
              ) : null}
              {docs.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    className="atlas-link"
                    onClick={() => onInspectReceipt?.(d.url)}
                  >
                    {d.label} →
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="atlas-meta" style={{ marginTop: '1.5rem' }}>
            Aún no hay cotización ni entrega sellada. Eso aparece cuando la
            fundación y el veedor avanzan la historia.
          </p>
        )}
      </div>

      {showQrModal && (
        <WhatsAppQrModal
          campaign={campaign}
          shareUrl={shareUrl}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </div>
  )
}
