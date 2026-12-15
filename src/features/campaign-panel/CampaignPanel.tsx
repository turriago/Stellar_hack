import React, { useEffect, useState } from 'react'
import { ArrowLeft, QrCode, Share2 } from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'
import { CampaignTimeline } from './CampaignTimeline'
import { EvidencePostcard } from './EvidencePostcard'
import { GiftGrid } from './GiftGrid'
import { WhatsAppQrModal } from './WhatsAppQrModal'

export interface CampaignPanelProps {
  campaign: Campaign
  shareUrl?: string
  onBack?: () => void
  onDonateClick?: (campaign: Campaign) => void
  onInspectReceipt?: (url: string) => void
  /** Incrementar para abrir el modal QR desde fuera (roles ciudadano). */
  openShareSignal?: number
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')}`

export const CampaignPanel: React.FC<CampaignPanelProps> = ({
  campaign,
  shareUrl = typeof window !== 'undefined'
    ? window.location.href
    : 'https://farol.atlantico.co',
  onBack,
  onDonateClick,
  onInspectReceipt,
  openShareSignal = 0,
}) => {
  const [showQrModal, setShowQrModal] = useState(false)

  useEffect(() => {
    if (openShareSignal > 0) setShowQrModal(true)
  }, [openShareSignal])

  const pct = Math.min(
    100,
    Math.round((campaign.raisedCop / Math.max(1, campaign.goalCop)) * 100),
  )

  const statusText =
    campaign.status === 'verificado'
      ? 'Verificado (100%)'
      : campaign.status === 'resguardo'
        ? 'En caja segura (100%)'
        : `Recaudando (${pct}%)`

  const statusColor =
    campaign.status === 'verificado'
      ? 'var(--state-verificado, #1a7f4b)'
      : campaign.status === 'resguardo'
        ? 'var(--state-resguardo, #0d6e7a)'
        : 'var(--state-recaudando, #e69f00)'

  return (
    <div
      className="mx-auto flex min-h-full w-full max-w-md flex-col gap-4 bg-[var(--bg-arena,#faf6ef)] px-5 py-5 text-[var(--ink-cafe,#1c1917)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al mapa"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--ink-cafe,#1c1917)] transition hover:bg-[#EFE7D8]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-[13px] font-bold text-[var(--ink-cafe,#1c1917)]">
          {campaign.municipality}, {campaign.neighborhood}
        </span>
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          aria-label="Compartir campaña"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--ink-cafe,#1c1917)] transition hover:bg-[#EFE7D8]"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </header>

      <section className="flex flex-col gap-2.5 pt-1">
        <h1
          className="text-[28px] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--ink-cafe,#1c1917)]"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
        >
          {campaign.title}
        </h1>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className="inline-flex items-center gap-1.5 font-bold"
            style={{ color: statusColor }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: statusColor }}
            />
            {statusText}
          </span>
          {campaign.veedorName ? (
            <span className="text-[var(--ink-barro,#61584f)]">
              Veeduría:{' '}
              <strong className="text-[var(--ink-cafe,#1c1917)]">
                {campaign.veedorName}
              </strong>
            </span>
          ) : null}
        </div>

        <div className="mt-1 flex flex-col gap-1.5">
          <div
            className="flex items-baseline justify-between gap-2"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-[30px] font-bold leading-none text-[var(--ink-cafe,#1c1917)]"
                style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
              >
                {campaign.itemCurrent}
              </span>
              <span className="text-[13px] font-semibold text-[var(--ink-barro,#61584f)]">
                de {campaign.itemTarget} {campaign.itemLabel}
              </span>
            </div>
            <span className="text-xs font-semibold text-[var(--ink-barro,#61584f)]">
              {formatCop(campaign.raisedCop)} / {formatCop(campaign.goalCop)} COP
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E7DEC9]">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, backgroundColor: statusColor }}
            />
          </div>
        </div>
      </section>

      <CampaignTimeline campaign={campaign} />

      <GiftGrid
        current={campaign.itemCurrent}
        target={campaign.itemTarget}
        goalCop={campaign.goalCop}
        itemLabel={campaign.itemLabel}
      />

      <EvidencePostcard
        campaign={campaign}
        onInspectReceipt={onInspectReceipt}
      />

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-4 py-3 text-[13px] font-bold text-[var(--ink-cafe,#1c1917)] transition hover:bg-[#F7F1E5]"
        >
          <QrCode className="h-4 w-4 text-[var(--state-verificado,#1a7f4b)]" />
          <span>Compartir QR por WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={() => onDonateClick?.(campaign)}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3.5 text-[15px] font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 active:scale-[0.99]"
        >
          Aportar a {campaign.municipality}
        </button>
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
