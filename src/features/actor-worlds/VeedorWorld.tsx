import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  ShieldAlert,
} from 'lucide-react'
import type { Campaign, Role } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  approveDelivery,
  canApprove,
  formatCop,
  statusLabel,
} from '../role-actions'
import { CajaSeguraLedger } from '../ledger'

export interface VeedorWorldProps {
  campaigns: Campaign[]
  selectedId?: string
  ledger: LedgerEvent[]
  onSelectCampaign?: (campaign: Campaign) => void
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor?: () => void
  onGoToActor?: (role: Role) => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
  onReportInconsistency?: (campaign: Campaign, message: string) => void
}

export function VeedorWorld({
  campaigns,
  selectedId,
  ledger,
  onSelectCampaign,
  onUpdateCampaign,
  onGoToActor,
  onAfterStageChange,
  onReportInconsistency,
}: VeedorWorldProps) {
  const [internalId, setInternalId] = useState<string>(
    () =>
      campaigns.find((c) => c.status === 'resguardo')?.id ??
      campaigns[0]?.id ??
      '',
  )
  const activeId = selectedId || internalId

  const [checks, setChecks] = useState({
    quantity: false,
    invoice: false,
    privacy: false,
  })
  const [showReportBox, setShowReportBox] = useState(false)
  const [reportReason, setReportReason] = useState(
    'Faltan unidades o la factura no coincide con la cotización.',
  )
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{
    kind: 'ok' | 'error'
    message: string
  } | null>(null)

  const selected = useMemo(
    () => campaigns.find((c) => c.id === activeId) ?? campaigns[0] ?? null,
    [campaigns, activeId],
  )

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  if (!selected) return null

  const ready = canApprove(selected)
  const allChecked = checks.quantity && checks.invoice && checks.privacy
  const stage2Cop = Math.round(selected.goalCop * 0.6)
  const deliveryEvidence = selected.milestones[1]?.evidence ?? []
  const veedorName = selected.veedorName ?? 'Líder comunitario del barrio'

  async function confirm() {
    if (!selected) return
    setBusy(true)
    setToast(null)
    try {
      await new Promise((r) => setTimeout(r, 180))
      const result = approveDelivery(selected)
      if (!result.ok) {
        setToast({
          kind: 'error',
          message: result.reason ?? 'No se pudo confirmar la entrega.',
        })
        return
      }
      onUpdateCampaign(result.campaign)
      await onAfterStageChange?.(selected, result.campaign)
      setToast({
        kind: 'ok',
        message: `Entrega confirmada. Se liberó el 60% final (${formatCop(stage2Cop)}) y el sello verde ya es público.`,
      })
    } finally {
      setBusy(false)
    }
  }

  function submitReport() {
    if (!selected) return
    const cleanReason =
      reportReason.trim() || 'Inconsistencia reportada en territorio.'
    const fullMessage = `${veedorName}: ${cleanReason} (Saldo retenido en caja segura).`
    onReportInconsistency?.(selected, fullMessage)
    setShowReportBox(false)
    setToast({ kind: 'error', message: fullMessage })
  }

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 text-[var(--ink-cafe)] sm:px-6"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-piedra)] pb-4">
        <div>
          <span className="text-[10px] font-extrabold tracking-[0.12em] text-[var(--state-verificado)]">
            ACTA DE INSPECCIÓN TERRITORIAL · VEEDOR
          </span>
          <h1
            className="mt-1 text-2xl font-bold tracking-[-0.025em] sm:text-3xl"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            {selected.title}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--ink-barro)]">
            Veeduría: <strong className="text-[var(--ink-cafe)]">{veedorName}</strong>{' '}
            · {selected.neighborhood}, {selected.municipality} · Estado:{' '}
            <strong>{statusLabel(selected.status)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {campaigns.map((c) => {
            const active = c.id === selected.id
            const pending = c.status === 'resguardo'
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setInternalId(c.id)
                  onSelectCampaign?.(c)
                  setToast(null)
                  setShowReportBox(false)
                  setChecks({ quantity: false, invoice: false, privacy: false })
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--ink-cafe)] bg-[var(--ink-cafe)] text-[var(--surface-cal)]'
                    : 'border-[var(--border-piedra)] bg-[var(--surface-cal)] text-[var(--ink-barro)] hover:border-[var(--ink-cafe)]'
                }`}
              >
                {pending && (
                  <span className="h-2 w-2 rounded-full bg-[var(--state-resguardo)]" />
                )}
                <span>{c.municipality}</span>
              </button>
            )
          })}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-5 sm:grid-cols-2">
            <div className="border-b border-[var(--border-piedra)] pb-4 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--ink-barro)]">
                LO PROMETIDO AL BARRIO
              </span>
              <p
                className="mt-1.5 text-xl font-bold"
                style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
              >
                {selected.itemTarget} {selected.itemLabel}
              </p>
              <p
                className="mt-1 text-xs text-[var(--ink-barro)]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                Meta total: {formatCop(selected.goalCop)}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-barro)]">
                Saldo en juego (Etapa 2 · 60%):{' '}
                <strong className="text-[var(--ink-cafe)]">
                  {formatCop(stage2Cop)}
                </strong>
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--state-resguardo)]">
                EVIDENCIA SUBIDA POR LA FUNDACIÓN
              </span>
              {deliveryEvidence.length === 0 ? (
                <p className="text-xs text-[var(--ink-barro)]">
                  La fundación aún no ha subido foto ni factura de entrega.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {deliveryEvidence.map((ev) => {
                    const isRealImg =
                      ev.kind === 'foto' &&
                      (ev.url.startsWith('blob:') || ev.url.startsWith('data:'))
                    return (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] p-2.5"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold">
                          {ev.kind === 'foto' ? (
                            <ImageIcon className="h-3.5 w-3.5 text-[var(--state-verificado)]" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-[var(--state-resguardo)]" />
                          )}
                          <span>{ev.label}</span>
                        </div>
                        {isRealImg && (
                          <img
                            src={ev.url}
                            alt={ev.label}
                            className="mt-2 h-24 w-full rounded-lg object-cover"
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-5">
            <h2
              className="text-lg font-bold"
              style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
            >
              Lista de verificación en territorio
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-barro)]">
              Marca los 3 puntos después de inspeccionar físicamente la entrega:
            </p>

            <div className="mt-3 flex flex-col gap-2.5">
              {[
                {
                  key: 'quantity' as const,
                  label: `Cantidad completa: llegaron los ${selected.itemTarget} ${selected.itemLabel} al barrio.`,
                },
                {
                  key: 'invoice' as const,
                  label:
                    'La factura de compra coincide con los bienes entregados.',
                },
                {
                  key: 'privacy' as const,
                  label:
                    'Privacidad Ley 1581: la foto no expone rostros identificables de menores.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-cafe)]"
                >
                  <input
                    type="checkbox"
                    checked={checks[item.key]}
                    disabled={selected.status === 'verificado'}
                    onChange={(e) =>
                      setChecks((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[var(--state-verificado)]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-5">
          <section className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-5">
            <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--ink-barro)]">
              VEREDICTO DEL VEEDOR
            </span>

            {selected.status === 'recaudando' && (
              <div className="mt-2 flex flex-col gap-3">
                <p className="text-xs leading-relaxed text-[var(--ink-barro)]">
                  Esta campaña sigue recaudando o esperando la cotización de la
                  fundación (Etapa 1). Cuando pase a <strong>En caja segura</strong>,
                  se habilitará tu verificación.
                </p>
                <button
                  type="button"
                  onClick={() => onGoToActor?.('fundacion')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-4 text-xs font-bold text-[var(--ink-cafe)]"
                >
                  <span>Ir a Mesa de Fundación (Etapa 1 y 2)</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {selected.status === 'resguardo' && (
              <div className="mt-3 flex flex-col gap-2.5">
                {!ready && (
                  <p className="rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] p-3 text-xs text-[var(--ink-barro)]">
                    Falta que la fundación cargue la foto y factura en{' '}
                    <button
                      type="button"
                      onClick={() => onGoToActor?.('fundacion')}
                      className="font-bold text-[var(--state-resguardo)] underline"
                    >
                      Mesa de Fundación
                    </button>
                    .
                  </p>
                )}

                <button
                  type="button"
                  disabled={busy || !ready || !allChecked}
                  onClick={() => void confirm()}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--state-verificado)] px-4 text-sm font-bold text-[var(--surface-cal)] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Confirmar entrega y liberar 60% ({formatCop(stage2Cop)})
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowReportBox((v) => !v)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--brand-cayena)] bg-[var(--surface-cal)] px-4 text-xs font-bold text-[var(--brand-cayena)] transition hover:bg-[#FDF2EE]"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Reportar inconsistencia (Retener caja)</span>
                </button>

                {showReportBox && (
                  <div className="mt-1 flex flex-col gap-2 rounded-xl border border-[var(--brand-cayena)] bg-[#FDF2EE] p-3">
                    <label className="text-[11px] font-bold text-[var(--ink-cafe)]">
                      Motivo de la retención (queda en bitácora pública):
                    </label>
                    <textarea
                      rows={2}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-2 text-xs text-[var(--ink-cafe)] outline-none"
                    />
                    <button
                      type="button"
                      onClick={submitReport}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-cayena)] px-3 text-xs font-bold text-[var(--surface-cal)]"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Registrar retención pública</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {selected.status === 'verificado' && (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-[#E8F5EE] p-3 text-xs font-bold text-[var(--state-verificado)]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Entrega verificada. El 100% de la caja segura ya fue liberado
                  con recibo público.
                </span>
              </div>
            )}

            {toast && (
              <div
                role="status"
                className={`mt-3 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-3 py-2.5 text-xs font-semibold ${
                  toast.kind === 'error'
                    ? 'text-[var(--brand-cayena)]'
                    : 'text-[var(--state-verificado)]'
                }`}
              >
                {toast.message}
              </div>
            )}
          </section>

          <CajaSeguraLedger
            events={campaignLedger}
            title="Bitácora pública de auditoría"
            emptyHint="Aquí aparece la cadena completa: aportes ciudadanos, anticipo del 40%, evidencias y cierre del 60%."
          />
        </aside>
      </div>
    </div>
  )
}
