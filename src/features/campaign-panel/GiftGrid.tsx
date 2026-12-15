import React, { useState } from 'react'
import { Gift } from 'lucide-react'

export interface GiftGridProps {
  current: number
  target: number
  goalCop: number
  itemLabel: string
}

export const GiftGrid: React.FC<GiftGridProps> = ({
  current,
  target,
  goalCop,
  itemLabel,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const unitCop = Math.round(goalCop / Math.max(1, target))
  const remaining = Math.max(0, target - current)

  return (
    <section className="rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-[var(--ink-cafe,#1c1917)]">
          {target} {itemLabel} en camino
        </h3>
        <span
          className="text-[11px] font-semibold text-[var(--ink-barro,#61584f)]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {current} encendidos · {remaining} por cubrir
        </span>
      </div>

      <div className="mt-3 grid grid-cols-10 gap-1.5">
        {Array.from({ length: target }, (_, idx) => {
          const lit = idx < current
          const isSelected = selectedIndex === idx
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedIndex(isSelected ? null : idx)}
              title={`${itemLabel} #${idx + 1} · $${unitCop.toLocaleString('es-CO')} COP`}
              className={`flex min-h-9 items-center justify-center rounded-[5px] border transition sm:min-h-11 ${
                lit
                  ? 'border-[var(--state-recaudando,#e69f00)] bg-[var(--state-recaudando,#e69f00)] text-[var(--surface-cal,#fffdf9)]'
                  : 'border-[#D5CBB8] bg-[var(--surface-cal,#fffdf9)] text-transparent hover:border-[var(--brand-cayena,#d94e28)]'
              } ${isSelected ? 'ring-2 ring-[var(--ink-cafe,#1c1917)] ring-offset-1' : ''}`}
            >
              {lit && <Gift className="h-3.5 w-3.5" />}
            </button>
          )
        })}
      </div>

      {selectedIndex !== null && (
        <p
          className="mt-2.5 text-[11px] font-medium text-[var(--ink-barro,#61584f)]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          Unidad #{selectedIndex + 1} ·{' '}
          {selectedIndex < current
            ? 'Aporte confirmado en caja segura'
            : `Disponible por $${unitCop.toLocaleString('es-CO')} COP`}
        </p>
      )}
    </section>
  )
}
