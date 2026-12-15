import React, { useState } from 'react'
import { ArrowLeft, QrCode } from 'lucide-react'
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

  const statusTag =
    campaign.status === 'verificado'
      ? { text: 'VERIFICADO · 100% ENTREGADO', color: '#1A7F4B' }
      : campaign.status === 'resguardo'
        ? { text: 'EN CAJA SEGURA · 100%', color: '#0D6E7A' }
        : { text: `RECAUDANDO · ${pct}% COMPLETADO`, color: '#996600' }

  return (
    <div
      className="mx-auto flex min-h-full w-full max-w-md flex-col gap-3.5 bg-[var(--bg-arena,#faf6ef)] px-[18px] py-5 text-[var(--ink-cafe,#1c1917)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex items-center justify-between border-b border-[var(--border-piedra,#e6ddd0)] pb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al mapa"
          className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] text-[var(--ink-cafe,#1c1917)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <span className="text-[11px] font-bold tracking-[0.09em] text-[var(--ink-barro,#61584f)]">
          {campaign.municipality.toUpperCase()} ·{' '}
          {campaign.neighborhood.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          aria-label="Compartir QR de campaña"
          className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] text-[var(--ink-cafe,#1c1917)]"
        >
          <QrCode className="h-[17px] w-[17px]" />
        </button>
      </header>

      <section className="border-b border-[var(--border-piedra,#e6ddd0)] pb-3.5">
        <span
          className="text-[11px] font-extrabold tracking-[0.06em]"
          style={{ color: statusTag.color }}
        >
          {statusTag.text}
        </span>

        <h1
          className="mt-1.5 text-[28px] font-bold leading-[1.06] tracking-[-0.025em] text-[var(--ink-cafe,#1c1917)]"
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
            className="flex items-center justify-between text-[13px]"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <span className="font-bold">
              {campaign.itemCurrent} de {campaign.itemTarget}{' '}
              {campaign.itemLabel}
            </span>
            <span className="font-semibold text-[var(--ink-barro,#61584f)]">
              {formatCop(campaign.raisedCop)} / {formatCop(campaign.goalCop)}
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
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-4 py-2.5 text-[13px] font-bold text-[var(--ink-cafe,#1c1917)] transition hover:bg-[#F7F1E5]"
        >
          <QrCode className="h-4 w-4 text-[var(--state-verificado,#1a7f4b)]" />
          <span>Compartir QR por WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={() => onDonateClick?.(campaign)}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3 text-[15px] font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 active:scale-[0.99]"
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
