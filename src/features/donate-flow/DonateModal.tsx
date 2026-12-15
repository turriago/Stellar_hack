import React, { useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Gift,
  Heart,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react'
import type { Campaign } from '../../shared/types/campaign'

export interface DonationPayload {
  campaignId: string
  amountCop: number
  tipCop: number
  itemsCount: number
}

export interface DonateModalProps {
  campaign: Campaign
  isOpen?: boolean
  onClose: () => void
  onConfirmDonation?: (payload: DonationPayload) => Promise<void> | void
}

type AmountMode = '1' | '2' | 'custom'

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')} COP`

export const DonateModal: React.FC<DonateModalProps> = ({
  campaign,
  isOpen = true,
  onClose,
  onConfirmDonation,
}) => {
  const unitCop = Math.max(
    1000,
    Math.round(campaign.goalCop / Math.max(1, campaign.itemTarget)),
  )
  const remainingUnits = Math.max(0, campaign.itemTarget - campaign.itemCurrent)

  const [mode, setMode] = useState<AmountMode>('2')
  const [customCop, setCustomCop] = useState<string>('90000')
  const [tipCop, setTipCop] = useState<number>(3000)
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [confirmed, setConfirmed] = useState<boolean>(false)

  const amountCop = useMemo(() => {
    if (mode === '1') return unitCop
    if (mode === '2') return unitCop * 2
    const parsed = Number(customCop.replace(/[^\d]/g, ''))
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
  }, [mode, unitCop, customCop])

  const itemsCount = useMemo(
    () => Math.max(1, Math.round(amountCop / unitCop)),
    [amountCop, unitCop],
  )

  const totalCop = amountCop + tipCop
  const barrioSharePct =
    totalCop > 0 ? Math.max(10, Math.round((amountCop / totalCop) * 100)) : 100
  const tipSharePct = Math.max(0, 100 - barrioSharePct)

  if (!isOpen) return null

  const handleSubmit = async () => {
    if (amountCop <= 0 || submitting) return
    setSubmitting(true)
    try {
      await onConfirmDonation?.({
        campaignId: campaign.id,
        amountCop,
        tipCop,
        itemsCount,
      })
      setConfirmed(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/35 sm:items-center sm:p-4"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <div className="w-full max-w-[390px] rounded-t-3xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-5 pb-7 pt-3 shadow-[0_-8px_28px_rgba(28,25,23,0.18)] sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-piedra,#e6ddd0)] sm:hidden" />

        <header className="flex items-start justify-between gap-3">
          <div>
            <h2
              className="text-2xl font-bold leading-tight text-[var(--ink-cafe,#1c1917)]"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              Aporte en 2 toques
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--ink-barro,#61584f)]">
              {campaign.title} · Quedan {remainingUnits} disponibles
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {confirmed ? (
          <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] p-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5EE] text-[var(--state-verificado,#1a7f4b)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3
              className="text-xl font-bold text-[var(--ink-cafe,#1c1917)]"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              ¡Aporte en caja segura!
            </h3>
            <p
              className="text-xs text-[var(--ink-barro,#61584f)]"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              Sumaste {formatCop(amountCop)} ({itemsCount} {campaign.itemLabel})
              para {campaign.municipality} · {campaign.neighborhood}.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--state-resguardo,#0d6e7a)] hover:underline"
            >
              <span>Comprobar recibo público</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 w-full rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3 text-sm font-bold text-[var(--surface-cal,#fffdf9)]"
            >
              Volver al mapa
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
                1. Elige cuántos {campaign.itemLabel} quieres sumar
              </span>

              {(
                [
                  {
                    id: '1' as const,
                    title: `1 juguete ($${unitCop.toLocaleString('es-CO')})`,
                    sub: `Un regalo completo en ${campaign.neighborhood}`,
                    Icon: Gift,
                  },
                  {
                    id: '2' as const,
                    title: `2 juguetes ($${(unitCop * 2).toLocaleString('es-CO')})`,
                    sub: `Aporte más elegido en ${campaign.municipality}`,
                    Icon: Sparkles,
                  },
                  {
                    id: 'custom' as const,
                    title: 'Otro valor',
                    sub: 'Ingresa el monto en COP que prefieras',
                    Icon: Pencil,
                  },
                ] as const
              ).map(({ id, title, sub, Icon }) => {
                const selected = mode === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    className={`flex w-full items-center justify-between rounded-[14px] border px-3.5 py-3 text-left transition ${
                      selected
                        ? 'border-2 border-[var(--brand-cayena,#d94e28)] bg-[#FDF2EE]'
                        : 'border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] hover:border-[#CBBFA9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-[10px] ${
                          selected
                            ? 'bg-[var(--brand-cayena,#d94e28)] text-[var(--surface-cal,#fffdf9)]'
                            : 'bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-barro,#61584f)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[15px] font-bold text-[var(--ink-cafe,#1c1917)]">
                          {title}
                        </p>
                        <p className="text-[11px] text-[var(--ink-barro,#61584f)]">
                          {sub}
                        </p>
                      </div>
                    </div>

                    {selected ? (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-cayena,#d94e28)] text-[var(--surface-cal,#fffdf9)]">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="h-5 w-5 rounded-full border border-[var(--border-piedra,#e6ddd0)]" />
                    )}
                  </button>
                )
              })}

              {mode === 'custom' && (
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] px-3 py-2">
                  <span className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
                    COP $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customCop}
                    onChange={(e) => setCustomCop(e.target.value)}
                    placeholder="90000"
                    className="w-full bg-transparent text-sm font-bold text-[var(--ink-cafe,#1c1917)] outline-none"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] p-3.5">
              <span className="text-xs font-bold text-[var(--ink-cafe,#1c1917)]">
                2. Separación clara de tu aporte
              </span>

              <div className="flex h-3 w-full gap-1 overflow-hidden">
                <div
                  className="h-full rounded-l-full rounded-r-[3px] bg-[var(--state-resguardo,#0d6e7a)] transition-all"
                  style={{ width: `${barrioSharePct}%` }}
                />
                {tipCop > 0 && (
                  <div
                    className="h-full rounded-l-[3px] rounded-r-full bg-[var(--state-recaudando,#e69f00)] transition-all"
                    style={{ width: `${Math.max(4, tipSharePct)}%` }}
                  />
                )}
              </div>

              <div
                className="flex flex-col gap-1 text-xs"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-cafe,#1c1917)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--state-resguardo,#0d6e7a)]" />
                    Aporte al barrio (100% {campaign.itemLabel})
                  </span>
                  <span className="font-bold text-[var(--ink-cafe,#1c1917)]">
                    {formatCop(amountCop)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-barro,#61584f)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--state-recaudando,#e69f00)]" />
                    Propina voluntaria Farol (opcional)
                  </span>
                  <span className="font-semibold text-[var(--ink-barro,#61584f)]">
                    {formatCop(tipCop)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { label: 'Sin propina ($0)', value: 0 },
                  { label: '$3.000 (5%)', value: 3000 },
                  { label: '$5.000', value: 5000 },
                ].map((tp) => {
                  const active = tipCop === tp.value
                  return (
                    <button
                      key={tp.value}
                      type="button"
                      onClick={() => setTipCop(tp.value)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FFFDF9]'
                          : 'border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] text-[var(--ink-barro,#61584f)]'
                      }`}
                    >
                      {tp.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div
                className="flex items-center justify-between"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                <span className="text-[13px] font-semibold text-[var(--ink-barro,#61584f)]">
                  Total a aportar · Nequi / PSE
                </span>
                <span
                  className="text-xl font-bold text-[var(--ink-cafe,#1c1917)]"
                  style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                >
                  {formatCop(totalCop)}
                </span>
              </div>

              <button
                type="button"
                disabled={amountCop <= 0 || submitting}
                onClick={handleSubmit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--brand-cayena,#d94e28)] px-5 py-3.5 text-base font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Registrando aporte...'
                    : `Aportar a ${campaign.municipality}`}
                </span>
                <Heart className="h-4 w-4" />
              </button>

              <p className="text-center text-[11px] text-[var(--ink-barro,#61584f)]">
                Recibo inmediato · Tu aporte enciende {itemsCount}{' '}
                {campaign.itemLabel} en el mapa
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
