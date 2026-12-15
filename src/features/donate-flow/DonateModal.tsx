import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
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

function singularItem(label: string): string {
  const lower = label.toLowerCase()
  if (lower === 'juguetes') return 'juguete'
  if (lower === 'mercados familiares') return 'mercado familiar'
  if (lower === 'kits escolares') return 'kit escolar'
  if (lower.endsWith('s') && label.length > 2) return label.slice(0, -1)
  return label
}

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
  const oneLabel = singularItem(campaign.itemLabel)

  const [mode, setMode] = useState<AmountMode>('2')
  const [customCop, setCustomCop] = useState<string>(String(unitCop * 3))
  const [tipEnabled, setTipEnabled] = useState(true)
  const [tipCop, setTipCop] = useState<number>(3000)
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const effectiveTip = tipEnabled ? tipCop : 0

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

  const totalCop = amountCop + effectiveTip
  const barrioSharePct =
    totalCop > 0 ? Math.max(10, Math.round((amountCop / totalCop) * 100)) : 100
  const tipSharePct = Math.max(0, 100 - barrioSharePct)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSubmit = async () => {
    if (amountCop <= 0 || submitting) return
    setSubmitting(true)
    try {
      await onConfirmDonation?.({
        campaignId: campaign.id,
        amountCop,
        tipCop: effectiveTip,
        itemsCount,
      })
      setConfirmed(true)
    } finally {
      setSubmitting(false)
    }
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aporte en 2 toques"
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-[#1C1917]/45 sm:items-center sm:p-4"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[92svh] w-full max-w-[420px] overflow-y-auto rounded-t-3xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-5 pb-5 pt-3 shadow-[0_-8px_28px_rgba(28,25,23,0.18)] sm:rounded-3xl">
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
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] text-[var(--ink-cafe,#1c1917)]"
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
            <p
              className="text-[11px] text-[var(--ink-barro,#61584f)]"
              style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}
            >
              Cuenta de aporte · recibo listo para comprobar
            </p>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[var(--state-resguardo,#0d6e7a)] hover:underline"
            >
              <span>Comprobar recibo público ↗</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 w-full rounded-xl bg-[var(--brand-cayena,#d94e28)] px-4 py-3.5 text-sm font-bold text-[var(--surface-cal,#fffdf9)]"
            >
              Volver al mapa
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
                1. Elige cuántos {campaign.itemLabel} quieres sumar
              </span>

              {(
                [
                  {
                    id: '1' as const,
                    title: `1 ${oneLabel} ($${unitCop.toLocaleString('es-CO')})`,
                    sub: `Un aporte completo en ${campaign.neighborhood}`,
                    Icon: Gift,
                  },
                  {
                    id: '2' as const,
                    title: `2 ${campaign.itemLabel} ($${(unitCop * 2).toLocaleString('es-CO')})`,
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
                    className={`flex min-h-14 w-full items-center justify-between rounded-[14px] border px-3.5 py-3 text-left transition ${
                      selected
                        ? 'border-2 border-[var(--brand-cayena,#d94e28)] bg-[#FDF2EE]'
                        : 'border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] hover:border-[#CBBFA9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${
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
                <div className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--bg-arena,#faf6ef)] px-3 py-2">
                  <span className="text-xs font-bold text-[var(--ink-barro,#61584f)]">
                    COP $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customCop}
                    onChange={(e) => setCustomCop(e.target.value)}
                    placeholder={String(unitCop * 3)}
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
                {effectiveTip > 0 && (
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
                    Propina voluntaria Farol
                  </span>
                  <span className="font-semibold text-[var(--ink-barro,#61584f)]">
                    {formatCop(effectiveTip)}
                  </span>
                </div>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-3 py-2">
                <input
                  type="checkbox"
                  checked={tipEnabled}
                  onChange={(e) => {
                    setTipEnabled(e.target.checked)
                    if (e.target.checked && tipCop === 0) setTipCop(3000)
                  }}
                  className="h-4 w-4 accent-[var(--brand-cayena,#d94e28)]"
                />
                <span className="text-[12px] font-semibold text-[var(--ink-cafe,#1c1917)]">
                  Propina voluntaria Farol (sostenibilidad)
                </span>
              </label>

              {tipEnabled ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    { label: '$3.000', value: 3000 },
                    { label: '$5.000', value: 5000 },
                    { label: '$10.000', value: 10000 },
                  ].map((tp) => {
                    const active = tipCop === tp.value
                    return (
                      <button
                        key={tp.value}
                        type="button"
                        onClick={() => setTipCop(tp.value)}
                        className={`min-h-11 rounded-full border px-3 text-[12px] font-semibold transition ${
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
              ) : null}
            </div>

            <p className="rounded-xl border border-[var(--border-piedra,#e6ddd0)] bg-[var(--surface-cal,#fffdf9)] px-3 py-2 text-[11px] leading-snug text-[var(--ink-barro,#61584f)]">
              Tu aporte queda en una{' '}
              <strong className="text-[var(--ink-cafe,#1c1917)]">
                caja segura por etapas
              </strong>{' '}
              y solo se paga cuando se confirme la entrega en{' '}
              {campaign.municipality}
              {campaign.veedorName ? ` (veeduría de ${campaign.veedorName})` : ''}
              .
            </p>

            <div className="flex flex-col gap-2">
              <div
                className="flex items-center justify-between gap-2"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                <span className="text-[13px] font-semibold text-[var(--ink-barro,#61584f)]">
                  Total · Nequi / PSE / Bre-B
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
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-[var(--brand-cayena,#d94e28)] px-5 py-3.5 text-base font-bold text-[var(--surface-cal,#fffdf9)] transition hover:brightness-95 disabled:opacity-50"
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

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent
}
