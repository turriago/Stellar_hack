import React, { useEffect, useRef } from 'react'
import { annotate } from 'rough-notation'
import { BadgeCheck, ExternalLink, FileText } from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'

export interface EvidencePostcardProps {
  campaign: Campaign
  onInspectReceipt?: (url: string) => void
}

export const EvidencePostcard: React.FC<EvidencePostcardProps> = ({
  campaign,
  onInspectReceipt,
}) => {
  const stampRef = useRef<HTMLDivElement | null>(null)
  const allEvidence = campaign.milestones.flatMap((m) => m.evidence)
  const photo = allEvidence.find((e) => e.kind === 'foto')
  const doc = allEvidence.find((e) => e.kind === 'factura')
  const isVerified = campaign.status === 'verificado'
  const inCaja = campaign.status === 'resguardo'
  const receiptUrl = photo?.url ?? doc?.url ?? '#'

  const stamp =
    isVerified
      ? {
          label: 'VERIFICADO',
          border: 'border-[var(--state-verificado,#1a7f4b)] bg-[#E8F5EE] text-[var(--state-verificado,#1a7f4b)]',
          color: '#1A7F4B',
        }
      : inCaja
        ? {
            label: 'EN CAJA',
            border: 'border-[var(--state-resguardo,#0d6e7a)] bg-[#E3F2F4] text-[var(--state-resguardo,#0d6e7a)]',
            color: '#0D6E7A',
          }
        : {
            label: 'RECAUDANDO',
            border: 'border-[var(--state-recaudando,#e69f00)] bg-[#FFF6E0] text-[#996600]',
            color: '#E69F00',
          }

  useEffect(() => {
    if (!stampRef.current || !isVerified) return
    const annotation = annotate(stampRef.current, {
      type: 'circle',
      color: '#1A7F4B',
      strokeWidth: 1.8,
      padding: 4,
      animationDuration: 600,
    })
    annotation.show()
    return () => annotation.remove()
  }, [isVerified, campaign.id])

  return (
    <section className="relative overflow-hidden border-2 border-[var(--ink-cafe,#1c1917)] bg-[var(--surface-cal,#fffdf9)] p-3">
      <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-[#EFE7D8]">
        {photo ? (
          <img
            src={photo.url}
            alt={photo.label}
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-[var(--ink-barro,#61584f)]">
            <FileText className="h-6 w-6 text-[var(--state-resguardo,#0d6e7a)]" />
            <span className="text-xs font-semibold">
              {doc?.label ?? 'Evidencia comunitaria'}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 pr-24">
        <p className="text-xs font-bold text-[var(--ink-cafe,#1c1917)]">
          {doc?.label ?? 'Lote #1 · Juguetería local'}
        </p>
        <p className="mt-0.5 text-[11px] text-[var(--ink-barro,#61584f)]">
          {campaign.itemCurrent} {campaign.itemLabel} registrados ·{' '}
          {campaign.neighborhood}
        </p>
        <button
          type="button"
          onClick={() => onInspectReceipt?.(receiptUrl)}
          className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-[11px] font-bold text-[var(--state-resguardo,#0d6e7a)] hover:underline"
        >
          <span>Comprobar recibo público</span>
          <ExternalLink className="h-3 w-3" />
        </button>
      </div>

      <div
        ref={stampRef}
        className={`absolute bottom-3.5 right-3.5 flex h-[74px] w-[74px] -rotate-6 flex-col items-center justify-center rounded-full border-2 text-center ${stamp.border}`}
      >
        <BadgeCheck className="h-3.5 w-3.5" />
        <span className="mt-0.5 text-[8px] font-extrabold tracking-wide">
          {stamp.label}
        </span>
        <span className="text-[9px] font-bold leading-tight">
          en {campaign.municipality}
        </span>
      </div>
    </section>
  )
}
