import React from 'react'
import { Check } from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'

export interface CampaignTimelineProps {
  campaign: Campaign
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')}`

export const CampaignTimeline: React.FC<CampaignTimelineProps> = ({
  campaign,
}) => {
  const goalReached = campaign.raisedCop >= campaign.goalCop
  const m1 = campaign.milestones[0]
  const m2 = campaign.milestones[1]

  const stations = [
    {
      id: 'meta',
      label: 'Meta reunida',
      sub: `${campaign.itemTarget} ${campaign.itemLabel}`,
      color: '#1A7F4B',
      done: goalReached || campaign.status !== 'recaudando',
    },
    {
      id: m1?.id ?? 'cotizacion',
      label: 'Etapa 1: Cotización (40%)',
      sub: formatCop(Math.round(campaign.goalCop * ((m1?.percent ?? 40) / 100))),
      color: '#0D6E7A',
      done: Boolean(m1?.completed) || campaign.status === 'resguardo' || campaign.status === 'verificado',
    },
    {
      id: m2?.id ?? 'entrega',
      label: 'Etapa 2: Entrega foto y factura (60%)',
      sub: formatCop(Math.round(campaign.goalCop * ((m2?.percent ?? 60) / 100))),
      color: '#1A7F4B',
      done: Boolean(m2?.completed) || campaign.status === 'verificado',
    },
  ]

  const completedCount = stations.filter((s) => s.done).length
  const linePct = completedCount >= 3 ? 100 : completedCount === 2 ? 50 : 0

  return (
    <section className="rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-4">
      <h3 className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
        Ruta de la entrega · Caja segura por etapas
      </h3>

      <div className="relative mt-3">
        <div className="absolute left-6 right-6 top-2.5 h-[3px] rounded-full bg-[#EDE6DA]">
          <div
            className="h-full rounded-full bg-[var(--state-verificado,#1a7f4b)] transition-all"
            style={{ width: `${linePct}%` }}
          />
        </div>

        <div className="relative grid grid-cols-3 gap-2">
          {stations.map((st, idx) => (
            <div
              key={st.id}
              className={`flex flex-col ${
                idx === 0
                  ? 'items-start text-left'
                  : idx === 1
                    ? 'items-center text-center'
                    : 'items-end text-right'
              }`}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors"
                style={{
                  borderColor: st.color,
                  backgroundColor: st.done ? st.color : '#FFFDF9',
                }}
              >
                {st.done && <Check className="h-3 w-3 text-[#FFFDF9]" />}
              </span>
              <span className="mt-1.5 text-[11px] font-bold leading-tight text-[var(--ink-cafe,#1c1917)]">
                {st.label}
              </span>
              <span
                className="text-[10px] font-medium text-[var(--ink-barro,#61584f)]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {st.sub}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
