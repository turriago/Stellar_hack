import React, { useState } from 'react'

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
    <section className="border-t border-[var(--border-piedra,#e6ddd0)] pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
          Mapa de {target} {itemLabel}
        </h3>
        <span
          className="text-xs font-semibold text-[var(--ink-cafe,#1c1917)]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {current} cubiertos, {remaining} disponibles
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
              aria-label={`${itemLabel} ${idx + 1}: ${lit ? 'cubierto' : 'disponible'}`}
              title={`${itemLabel} #${idx + 1} · $${unitCop.toLocaleString('es-CO')} COP`}
              className={`h-4 rounded-[4px] border transition ${
                lit
                  ? 'border-[var(--state-recaudando,#e69f00)] bg-[var(--state-recaudando,#e69f00)]'
                  : 'border-[#D6CBB8] bg-[#EDE5D7] hover:border-[var(--brand-cayena,#d94e28)]'
              } ${isSelected ? 'ring-2 ring-[var(--ink-cafe,#1c1917)] ring-offset-1 ring-offset-[#FAF6EF]' : ''}`}
            />
          )
        })}
      </div>

      {selectedIndex !== null && (
        <p
          className="mt-2.5 text-xs font-medium text-[var(--ink-barro,#61584f)]"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          Unidad #{selectedIndex + 1}:{' '}
          {selectedIndex < current
            ? 'aporte confirmado en caja segura'
            : `disponible por $${unitCop.toLocaleString('es-CO')} COP`}
        </p>
      )}
    </section>
  )
}
