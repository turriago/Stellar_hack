import { useMemo, useState } from 'react'
import type { Campaign } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  approveDelivery,
  canApprove,
  formatCop,
  reportInconsistency,
  statusLabel,
} from '../role-actions'
import { CajaSeguraLedger } from '../ledger'
import './actor-worlds.css'

export interface VeedorWorldProps {
  campaigns: Campaign[]
  ledger: LedgerEvent[]
  missionHint?: string
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor: () => void
  onGoToFundacion?: () => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
  onReportInconsistency?: (campaign: Campaign, message: string) => void
}

type Step = 'inbox' | 'review'

/** Solo entregas listas para confirmar (foto + factura). */
function needsVeedor(campaign: Campaign): boolean {
  return canApprove(campaign)
}

export function VeedorWorld({
  campaigns,
  ledger,
  missionHint,
  onUpdateCampaign,
  onChangeActor: _onChangeActor,
  onGoToFundacion,
  onAfterStageChange,
  onReportInconsistency,
}: VeedorWorldProps) {
  const [step, setStep] = useState<Step>('inbox')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; message: string } | null>(
    null,
  )

  const inbox = useMemo(
    () => campaigns.filter(needsVeedor),
    [campaigns],
  )

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? null,
    [campaigns, selectedId],
  )

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  const ready = selected ? canApprove(selected) : false
  const veedorName = selected?.veedorName ?? 'Veedor comunitario'

  async function confirm() {
    if (!selected) return
    setBusy(true)
    setToast(null)
    try {
      await new Promise((r) => setTimeout(r, 200))
      const result = approveDelivery(selected)
      if (!result.ok) {
        setToast({ kind: 'error', message: result.reason ?? 'No se pudo confirmar.' })
        return
      }
      onUpdateCampaign(result.campaign)
      await onAfterStageChange?.(selected, result.campaign)
      setToast({
        kind: 'ok',
        message: 'Entrega confirmada. Se libera el pago restante de la caja segura.',
      })
    } finally {
      setBusy(false)
    }
  }

  function report() {
    if (!selected) return
    const result = reportInconsistency(selected)
    onReportInconsistency?.(selected, result.message)
    setToast({ kind: 'error', message: result.message })
  }

  return (
    <div className="farol-world">
      <div className="farol-world__body">
        {step === 'inbox' || !selected ? (
          <>
            <p className="farol-world__kicker">
              Veedor · Revisar y confirmar en territorio
            </p>
            <p className="farol-world__hint">
              {missionHint ??
                'Aquí solo ves entregas en caja segura pendientes de confirmación territorial. No donas ni operas cotizaciones.'}
            </p>
            {inbox.length === 0 ? (
              <div className="farol-world__panel">
                <h2>Nada pendiente aún</h2>
                <p>
                  Primero la Fundación debe subir foto y factura de Galapa
                  (capítulo 2). Cuando estén listas, Doña Rosa las confirma
                  aquí.
                </p>
                {onGoToFundacion ? (
                  <div className="farol-world__actions" style={{ marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="farol-world__btn farol-world__btn--primary"
                      onClick={onGoToFundacion}
                    >
                      Ir a Fundación (capítulo 2)
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <ul className="farol-world__list">
                {inbox.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="farol-world__item"
                      onClick={() => {
                        setSelectedId(c.id)
                        setStep('review')
                        setToast(null)
                      }}
                    >
                      <p className="farol-world__item-title">{c.title}</p>
                      <p className="farol-world__item-meta">
                        {c.municipality} · {c.neighborhood}
                        {c.veedorName ? ` · ${c.veedorName}` : ''} ·{' '}
                        {formatCop(c.raisedCop)}
                      </p>
                      <span className="farol-world__badge farol-world__badge--resguardo">
                        {statusLabel(c.status)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="farol-world__panel">
            <button
              type="button"
              className="farol-world__btn farol-world__btn--secondary"
              style={{ marginBottom: '0.85rem' }}
              onClick={() => {
                setStep('inbox')
                setToast(null)
              }}
            >
              ← Cola de entregas
            </button>

            <h2>{selected.title}</h2>
            <p>
              Confirmación de <strong>{veedorName}</strong> en{' '}
              {selected.neighborhood}, {selected.municipality}. Revisa que la
              cantidad y la factura coincidan con lo prometido.
            </p>

            <ul className="farol-world__evidence">
              {(selected.milestones[1]?.evidence ?? []).map((e) => (
                <li key={e.id}>
                  <span>{e.label}</span>
                  <a href={e.url} target="_blank" rel="noreferrer">
                    Ver
                  </a>
                </li>
              ))}
            </ul>

            {(selected.milestones[1]?.evidence?.length ?? 0) === 0 ? (
              <p className="farol-world__hint">
                Aún faltan evidencias de la fundación (foto y factura).
              </p>
            ) : null}

            <div className="farol-world__actions">
              <button
                type="button"
                className="farol-world__btn farol-world__btn--confirm"
                disabled={busy || !ready}
                onClick={() => void confirm()}
              >
                Confirmar entrega y liberar pago
              </button>
              <button
                type="button"
                className="farol-world__btn farol-world__btn--secondary"
                disabled={busy || selected.status === 'verificado'}
                onClick={report}
              >
                Reportar inconsistencia
              </button>
            </div>

            {toast ? (
              <div
                className={`farol-world__toast farol-world__toast--${toast.kind}`}
                role="status"
              >
                {toast.message}
              </div>
            ) : null}

            <div style={{ marginTop: '1rem' }}>
              <CajaSeguraLedger
                events={campaignLedger}
                title="Bitácora que estás cerrando"
                emptyHint="Cuando confirmes, verás aquí la liberación del 60% con comprobante."
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
