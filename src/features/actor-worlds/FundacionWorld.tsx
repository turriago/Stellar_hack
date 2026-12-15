import { useMemo, useState, type ChangeEvent } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import type { Campaign, EvidenceKind, Role } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  attachDeliveryEvidence,
  attachQuote,
  cloneCampaign,
  formatCop,
  statusLabel,
} from '../role-actions'
import { CajaSeguraLedger } from '../ledger'

export interface FundacionWorldProps {
  campaigns: Campaign[]
  selectedId?: string
  ledger: LedgerEvent[]
  onSelectCampaign?: (campaign: Campaign) => void
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor?: () => void
  onGoToActor?: (role: Role) => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
}

function goalReached(campaign: Campaign): boolean {
  return (
    campaign.raisedCop >= campaign.goalCop ||
    campaign.itemCurrent >= campaign.itemTarget
  )
}

export function FundacionWorld({
  campaigns,
  selectedId,
  ledger,
  onSelectCampaign,
  onUpdateCampaign,
  onGoToActor,
  onAfterStageChange,
}: FundacionWorldProps) {
  const [internalId, setInternalId] = useState<string>(campaigns[0]?.id ?? '')
  const activeId = selectedId || internalId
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

  const stage1Cop = Math.round(selected.goalCop * 0.4)
  const stage2Cop = Math.round(selected.goalCop * 0.6)
  const missingItems = Math.max(0, selected.itemTarget - selected.itemCurrent)
  const missingCop = Math.max(0, selected.goalCop - selected.raisedCop)
  const isGoalDone = goalReached(selected)

  const quoteEvidence = selected.milestones[0]?.evidence ?? []
  const deliveryEvidence = selected.milestones[1]?.evidence ?? []
  const hasPhoto = deliveryEvidence.some((e) => e.kind === 'foto')
  const hasInvoice = deliveryEvidence.some((e) => e.kind === 'factura')
  const readyForVeedor = selected.status === 'resguardo' && hasPhoto && hasInvoice

  async function run(next: Campaign, message: string) {
    if (!selected) return
    setBusy(true)
    setToast(null)
    try {
      await new Promise((r) => setTimeout(r, 180))
      onUpdateCampaign(next)
      await onAfterStageChange?.(selected, next)
      setToast({ kind: 'ok', message })
    } finally {
      setBusy(false)
    }
  }

  function completeGoalDemo() {
    if (!selected) return
    const next = cloneCampaign(selected)
    next.itemCurrent = next.itemTarget
    next.raisedCop = next.goalCop
    void run(
      next,
      'Meta completa al 100%. Ya puedes enviar la cotización y liberar el anticipo del 40%.',
    )
  }

  function handleFileUpload(
    e: ChangeEvent<HTMLInputElement>,
    kind: EvidenceKind,
    defaultLabel: string,
  ) {
    const file = e.target.files?.[0]
    if (!file || !selected) return
    const previewUrl = URL.createObjectURL(file)
    void run(
      attachDeliveryEvidence(
        selected,
        kind,
        previewUrl,
        `${defaultLabel}: ${file.name}`,
      ),
      `${defaultLabel} adjuntada (${file.name}).`,
    )
  }

  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 text-[var(--ink-cafe)] sm:px-6"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-piedra)] pb-4">
        <div>
          <span className="text-[10px] font-extrabold tracking-[0.12em] text-[var(--state-resguardo)]">
            MESA DE OPERACIONES · FUNDACIÓN (SIN BOTÓN DE DONAR)
          </span>
          <h1
            className="mt-1 text-2xl font-bold tracking-[-0.025em] sm:text-3xl"
            style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
          >
            {selected.title}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--ink-barro)]">
            {selected.municipality} · {selected.neighborhood} · Estado actual:{' '}
            <strong className="text-[var(--ink-cafe)]">
              {statusLabel(selected.status)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {campaigns.map((c) => {
            const active = c.id === selected.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setInternalId(c.id)
                  onSelectCampaign?.(c)
                  setToast(null)
                }}
                className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--ink-cafe)] bg-[var(--ink-cafe)] text-[var(--surface-cal)]'
                    : 'border-[var(--border-piedra)] bg-[var(--surface-cal)] text-[var(--ink-barro)] hover:border-[var(--ink-cafe)]'
                }`}
              >
                {c.municipality}
              </button>
            )
          })}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-3.5">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--ink-barro)]">
                RECAUDADO VECINOS
              </span>
              <p
                className="mt-1 text-lg font-bold text-[var(--ink-cafe)]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatCop(selected.raisedCop)}
              </p>
              <p className="text-[11px] text-[var(--ink-barro)]">
                {selected.itemCurrent}/{selected.itemTarget}{' '}
                {selected.itemLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-3.5">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--state-resguardo)]">
                ETAPA 1 · ANTICIPO 40%
              </span>
              <p
                className="mt-1 text-lg font-bold text-[var(--ink-cafe)]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatCop(stage1Cop)}
              </p>
              <p className="text-[11px] text-[var(--ink-barro)]">
                {selected.status === 'recaudando'
                  ? 'Requiere meta + cotización'
                  : 'Anticipo liberado'}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-3.5">
              <span className="text-[10px] font-bold tracking-[0.08em] text-[var(--state-verificado)]">
                ETAPA 2 · SALDO 60%
              </span>
              <p
                className="mt-1 text-lg font-bold text-[var(--ink-cafe)]"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatCop(stage2Cop)}
              </p>
              <p className="text-[11px] text-[var(--ink-barro)]">
                {selected.status === 'verificado'
                  ? 'Saldo liberado'
                  : 'Lo libera el Veedor'}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-5">
            {selected.status === 'recaudando' && !isGoalDone && (
              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-extrabold tracking-[0.06em] text-[#996600]">
                  PASO ACTUAL · ESPERANDO CIERRE DE META
                </span>
                <h2
                  className="text-xl font-bold"
                  style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                >
                  Faltan {missingItems} {selected.itemLabel} (
                  {formatCop(missingCop)})
                </h2>
                <p className="text-xs leading-relaxed text-[var(--ink-barro)]">
                  Para evitar que la fundación adelante dinero de su bolsillo, el
                  anticipo del 40% ({formatCop(stage1Cop)}) se habilita apenas
                  los vecinos completen la meta.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={completeGoalDemo}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-4 text-xs font-bold text-[var(--ink-cafe)] transition hover:border-[var(--ink-cafe)]"
                  >
                    <span>Completar meta al 100% (para probar Etapa 1)</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {selected.status === 'recaudando' && isGoalDone && (
              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-extrabold tracking-[0.06em] text-[var(--state-resguardo)]">
                  PASO ACTUAL · ETAPA 1 (ANTICIPO 40%)
                </span>
                <h2
                  className="text-xl font-bold"
                  style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                >
                  Meta completa: envía la cotización del proveedor
                </h2>
                <p className="text-xs leading-relaxed text-[var(--ink-barro)]">
                  Al adjuntar la cotización se liberan{' '}
                  <strong>{formatCop(stage1Cop)}</strong> para separar el pedido
                  en la juguetería local.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      attachQuote(
                        selected,
                        '#cotizacion-sellada',
                        'Cotización Juguetería Atlántico',
                      ),
                      'Etapa 1 liberada: anticipo del 40% enviado desde la caja segura.',
                    )
                  }
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--state-resguardo)] px-4 text-sm font-bold text-[var(--surface-cal)] transition hover:brightness-95"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    Enviar cotización y liberar 40% ({formatCop(stage1Cop)})
                  </span>
                </button>
              </div>
            )}

            {selected.status === 'resguardo' && (
              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-[11px] font-extrabold tracking-[0.06em] text-[var(--state-resguardo)]">
                    PASO ACTUAL · ETAPA 2 (ENTREGA EN BARRIO)
                  </span>
                  <h2
                    className="mt-1 text-xl font-bold"
                    style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                  >
                    Sube la foto de entrega y la factura final
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-barro)]">
                    Protección Ley 1581: la fotografía debe mostrar los regalos o
                    canastas entregadas sin rostros identificables de menores.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">
                        1. Foto de entrega
                      </span>
                      {hasPhoto && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--state-verificado)]" />
                      )}
                    </div>
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-piedra)] bg-[var(--surface-cal)] px-3 text-xs font-semibold hover:border-[var(--ink-cafe)]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Elegir foto real</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleFileUpload(e, 'foto', 'Foto de entrega')
                        }
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          attachDeliveryEvidence(
                            selected,
                            'foto',
                            'demo:foto-entrega',
                            'Foto de entrega (Villa Olímpica)',
                          ),
                          'Foto de entrega sellada (sin rostros de menores).',
                        )
                      }
                      className="text-left text-[11px] font-semibold text-[var(--state-resguardo)] hover:underline"
                    >
                      Usar foto de prueba (demo)
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">
                        2. Factura de compra
                      </span>
                      {hasInvoice && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--state-verificado)]" />
                      )}
                    </div>
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-piedra)] bg-[var(--surface-cal)] px-3 text-xs font-semibold hover:border-[var(--ink-cafe)]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Elegir factura</span>
                      <input
                        type="file"
                        accept=".pdf,image/*"
                        className="sr-only"
                        onChange={(e) =>
                          handleFileUpload(e, 'factura', 'Factura de compra')
                        }
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          attachDeliveryEvidence(
                            selected,
                            'factura',
                            'demo:factura-compra',
                            'Factura #1042 · Juguetería local',
                          ),
                          'Factura sellada para revisión del veedor.',
                        )
                      }
                      className="text-left text-[11px] font-semibold text-[var(--state-resguardo)] hover:underline"
                    >
                      Usar factura de prueba (demo)
                    </button>
                  </div>
                </div>

                {readyForVeedor && (
                  <button
                    type="button"
                    onClick={() => onGoToActor?.('veedor')}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--state-verificado)] px-4 text-sm font-bold text-[var(--surface-cal)] transition hover:brightness-95"
                  >
                    <span>
                      Soportes completos · Pasar al Veedor para liberar 60%
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            {selected.status === 'verificado' && (
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-extrabold tracking-[0.06em] text-[var(--state-verificado)]">
                  JORNADA CERRADA · 100% LIBERADO
                </span>
                <h2
                  className="text-xl font-bold"
                  style={{ fontFamily: "'Bricolage Grotesque', sans-serif" }}
                >
                  Entrega verificada por el veedor del barrio
                </h2>
                <p className="text-xs text-[var(--ink-barro)]">
                  Tanto el anticipo del 40% como el saldo del 60% quedaron
                  registrados en el recibo público.
                </p>
              </div>
            )}

            {toast && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-3.5 py-2.5 text-xs font-semibold text-[var(--state-verificado)]"
              >
                {toast.message}
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-5">
          <section className="rounded-2xl border border-[var(--border-piedra)] bg-[var(--surface-cal)] p-4">
            <h3 className="text-xs font-bold tracking-[0.06em] text-[var(--ink-barro)]">
              CARPETA DE SOPORTES SELLADOS
            </h3>
            <div className="mt-3 flex flex-col gap-2.5">
              {[...quoteEvidence, ...deliveryEvidence].map((ev) => {
                const isRealImage =
                  ev.kind === 'foto' &&
                  (ev.url.startsWith('blob:') || ev.url.startsWith('data:'))
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--border-piedra)] bg-[var(--bg-arena)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--ink-cafe)]">
                        {ev.kind === 'foto' ? (
                          <ImageIcon className="h-4 w-4 text-[var(--state-verificado)]" />
                        ) : (
                          <FileText className="h-4 w-4 text-[var(--state-resguardo)]" />
                        )}
                        {ev.label}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-[var(--state-verificado)]">
                        Adjunto
                      </span>
                    </div>
                    {isRealImage && (
                      <img
                        src={ev.url}
                        alt={ev.label}
                        className="h-28 w-full rounded-lg object-cover"
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          <CajaSeguraLedger
            events={campaignLedger}
            title="Movimientos de caja de esta campaña"
            emptyHint="Cuando liberes Etapa 1 o subas soportes de Etapa 2, aparecerán aquí."
          />
        </aside>
      </div>
    </div>
  )
}
