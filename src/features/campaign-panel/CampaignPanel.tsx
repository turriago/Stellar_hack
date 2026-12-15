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
  `$${value.toLocaleString('es-CO')} COP`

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

  return (
    <div
      className="mx-auto flex min-h-full w-full max-w-md flex-col gap-3 bg-[var(--bg-arena,#faf6ef)] px-4 py-5 text-[var(--ink-cafe,#1c1917)]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al mapa"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] text-[var(--ink-cafe,#1c1917)]"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-bold">
          {campaign.municipality}, Atlántico
        </span>
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          aria-label="Compartir campaña"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] text-[var(--ink-cafe,#1c1917)]"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </header>

      <section className="rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF4DE] px-2.5 py-0.5 text-[11px] font-bold text-[#996600]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--state-recaudando,#e69f00)]" />
            {campaign.status === 'verificado'
              ? 'Verificado · 100%'
              : campaign.status === 'resguardo'
                ? 'En caja segura · 100%'
                : `Recaudando · ${pct}%`}
          </span>
          <span className="text-[11px] font-semibold text-[var(--ink-barro,#61584f)]">
            {campaign.neighborhood}
          </span>
        </div>

        <h1
          className="mt-2 text-[22px] font-bold leading-tight text-[var(--ink-cafe,#1c1917)]"
          style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
        >
          {campaign.title}
        </h1>

        {campaign.veedorName ? (
          <p className="mt-1.5 text-[12px] text-[var(--ink-barro,#61584f)]">
            Veeduría comunitaria:{' '}
            <strong className="text-[var(--ink-cafe,#1c1917)]">
              {campaign.veedorName}
            </strong>
          </p>
        ) : null}

        <div className="mt-3 flex flex-col gap-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDE6DA]">
            <div
              className="h-full rounded-full bg-[var(--state-recaudando,#e69f00)] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div
            className="flex items-center justify-between text-xs"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            <span className="font-bold">
              {campaign.itemCurrent} / {campaign.itemTarget}{' '}
              {campaign.itemLabel}
            </span>
            <span className="font-semibold text-[var(--ink-barro,#61584f)]">
              {formatCop(campaign.raisedCop)} / {formatCop(campaign.goalCop)}
            </span>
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-4 py-3 text-[13px] font-bold text-[var(--ink-cafe,#1c1917)] transition hover:bg-[#F7F1E5]"
        >
          <QrCode className="h-4 w-4 text-[var(--state-verificado,#1a7f4b)]" />
          <span>Compartir QR con vecinos (WhatsApp)</span>
        </button>

        <button
          type="button"
          onClick={() => onDonateClick?.(campaign)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3.5 text-[15px] font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 active:scale-[0.99]"
        >
          <span>Aportar a {campaign.municipality}</span>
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
