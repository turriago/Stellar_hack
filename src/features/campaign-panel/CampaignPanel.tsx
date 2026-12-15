import React, { useEffect, useRef, useState } from 'react'
import { annotate } from 'rough-notation'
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
}) => {
  const [showQrModal, setShowQrModal] = useState(false)
  const headlineMarkRef = useRef<HTMLSpanElement | null>(null)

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

  useEffect(() => {
    const el = headlineMarkRef.current
    if (!el) return
    let annotation = annotate(el, {
      type: 'underline',
      color: '#E69F00',
      strokeWidth: 3,
      padding: 2,
      animationDuration: 450,
    })
    annotation.show()

    const onResize = () => {
      annotation.remove()
      annotation = annotate(el, {
        type: 'underline',
        color: '#E69F00',
        strokeWidth: 3,
        padding: 2,
        animationDuration: 0,
      })
      annotation.show()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      annotation.remove()
    }
  }, [campaign.id])

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 bg-[var(--bg-arena,#faf6ef)] px-4 py-5 text-[var(--ink-cafe,#1c1917)] sm:px-6"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex items-center justify-between border-b border-[var(--border-piedra,#e6ddd0)] pb-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al mapa"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-3 text-xs font-bold text-[var(--ink-cafe,#1c1917)]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
          <span className="hidden sm:inline">Mapa Atlántico</span>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="border-b border-[var(--border-piedra,#e6ddd0)] pb-4">
            <span
              className="text-[11px] font-extrabold tracking-[0.06em]"
              style={{ color: statusTag.color }}
            >
              {statusTag.text}
            </span>

            <h1
              className="mt-1.5 text-[28px] font-bold leading-[1.06] tracking-[-0.025em] text-[var(--ink-cafe,#1c1917)] sm:text-[34px]"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              <span ref={headlineMarkRef}>{campaign.title}</span>
            </h1>

            <div className="mt-4 flex flex-col gap-2">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDE6DA]">
                <div
                  className="h-full rounded-full bg-[var(--state-recaudando,#e69f00)] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div
                className="flex flex-wrap items-center justify-between gap-2 text-[13px] sm:text-sm"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                <span className="font-bold">
                  {campaign.itemCurrent} de {campaign.itemTarget}{' '}
                  {campaign.itemLabel}
                </span>
                <span className="font-semibold text-[var(--ink-barro,#61584f)]">
                  {formatCop(campaign.raisedCop)} /{' '}
                  {formatCop(campaign.goalCop)}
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
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-28 lg:col-span-5">
          <EvidencePostcard
            campaign={campaign}
            onInspectReceipt={onInspectReceipt}
          />

          <div className="flex flex-col gap-2.5">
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
              <span>Aportar a {campaign.municipality}</span>
            </button>
          </div>
        </aside>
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
