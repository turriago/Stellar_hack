import React from 'react'
import { Check } from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'

export interface CampaignTimelineProps {
  campaign: Campaign
}

export const CampaignTimeline: React.FC<CampaignTimelineProps> = ({
  campaign,
}) => {
  const goalReached = campaign.raisedCop >= campaign.goalCop
  const m1 = campaign.milestones[0]
  const m2 = campaign.milestones[1]

  const stations = [
    {
      id: 'meta',
      label: 'Meta',
      sub: `${campaign.itemTarget} ${campaign.itemLabel}`,
      color: '#1A7F4B',
      done: goalReached || campaign.status !== 'recaudando',
    },
    {
      id: m1?.id ?? 'etapa-1',
      label: `Etapa 1 · ${m1?.percent ?? 40}%`,
      sub: m1?.label ?? 'Cotización',
      color: '#0D6E7A',
      done: Boolean(m1?.completed),
    },
    {
      id: m2?.id ?? 'etapa-2',
      label: `Etapa 2 · ${m2?.percent ?? 60}%`,
      sub: m2?.completed ? 'Verificado' : (m2?.label ?? 'Entrega con foto'),
      color: '#E69F00',
      done: Boolean(m2?.completed),
    },
  ]

  const completedCount = stations.filter((s) => s.done).length
  const linePct = completedCount >= 3 ? 100 : completedCount === 2 ? 50 : 0

  return (
    <section className="border-b border-[var(--border-piedra,#e6ddd0)] pb-3.5">
      <h3 className="text-[10px] font-bold tracking-[0.08em] text-[var(--ink-barro,#61584f)]">
        CAJA SEGURA POR ETAPAS
      </h3>

      <div className="relative mt-3">
        <div className="absolute left-4 right-4 top-2.5 h-[3px] rounded-full bg-[#EDE6DA]">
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
                  backgroundColor: st.done ? st.color : '#FAF6EF',
                }}
              >
                {st.done && <Check className="h-3 w-3 text-[#FFFDF9]" />}
              </span>
              <span className="mt-1.5 text-[11px] font-bold leading-tight text-[var(--ink-cafe,#1c1917)]">
                {st.label}
              </span>
              <span className="text-[10px] font-medium text-[var(--ink-barro,#61584f)]">
                {st.sub}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
