import { useMemo, useState } from 'react'
import type { Campaign } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  attachDeliveryEvidence,
  attachQuote,
  cloneCampaign,
  formatCop,
  statusLabel,
} from '../role-actions'
import { CajaSeguraLedger } from '../ledger'
import './actor-worlds.css'

export interface FundacionWorldProps {
  campaigns: Campaign[]
  ledger: LedgerEvent[]
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor: () => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
}

type Step = 'list' | 'detail'

function currentWizardStep(campaign: Campaign): 1 | 2 | 3 {
  if (campaign.status === 'verificado') return 3
  if (campaign.status === 'resguardo') return 2
  return 1
}

function goalReached(campaign: Campaign): boolean {
  return (
    campaign.raisedCop >= campaign.goalCop ||
    campaign.itemCurrent >= campaign.itemTarget
  )
}

export function FundacionWorld({
  campaigns,
  ledger,
  onUpdateCampaign,
  onChangeActor,
  onAfterStageChange,
}: FundacionWorldProps) {
  const [step, setStep] = useState<Step>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; message: string } | null>(
    null,
  )

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? null,
    [campaigns, selectedId],
  )

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  const wizard = selected ? currentWizardStep(selected) : 1

  async function run(next: Campaign, message: string) {
    if (!selected) return
    setBusy(true)
    setToast(null)
    try {
      await new Promise((r) => setTimeout(r, 200))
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
    void run(next, 'Meta completa (demo). Ya puedes enviar la cotización.')
  }

  return (
    <div className="farol-world">
      <div className="farol-world__bar">
        <div>
          <p className="farol-world__bar-title">Modo fundación</p>
          <p className="farol-world__bar-meta">
            Etapa 1 cotización · Etapa 2 evidencias
          </p>
        </div>
        <button type="button" className="farol-world__link" onClick={onChangeActor}>
          Cambiar actor
        </button>
      </div>

      <div className="farol-world__body">
        {step === 'list' || !selected ? (
          <>
            <p className="farol-world__hint">
              Elige una campaña. Aquí no se dona: operas la caja segura por
              etapas para no adelantar plata de tu bolsillo.
            </p>
            <ul className="farol-world__list">
              {campaigns.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="farol-world__item"
                    onClick={() => {
                      setSelectedId(c.id)
                      setStep('detail')
                      setToast(null)
                    }}
                  >
                    <p className="farol-world__item-title">{c.title}</p>
                    <p className="farol-world__item-meta">
                      {c.municipality} · {c.neighborhood} ·{' '}
                      {formatCop(c.raisedCop)} / {formatCop(c.goalCop)}
                    </p>
                    <span className={`farol-world__badge farol-world__badge--${c.status}`}>
                      {statusLabel(c.status)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="farol-world__panel">
            <button
              type="button"
              className="farol-world__btn farol-world__btn--secondary"
              style={{ marginBottom: '0.85rem' }}
              onClick={() => {
                setStep('list')
                setToast(null)
              }}
            >
              ← Mis campañas
            </button>

            <h2>{selected.title}</h2>
            <p>
              {selected.municipality} · {selected.neighborhood}
              {selected.veedorName ? ` · Veeduría: ${selected.veedorName}` : ''}
            </p>

            <div className="farol-world__steps" aria-label="Pasos de la fundación">
              <div className={`farol-world__step${wizard === 1 ? ' is-active' : ''}${wizard > 1 ? ' is-done' : ''}`}>
                1. Cotización 40%
              </div>
              <div className={`farol-world__step${wizard === 2 ? ' is-active' : ''}${wizard > 2 ? ' is-done' : ''}`}>
                2. Entrega
              </div>
              <div className={`farol-world__step${wizard === 3 ? ' is-active is-done' : ''}`}>
                3. Cerrado
              </div>
            </div>

            {wizard === 1 ? (
              <>
                <p>
                  <strong>Ahora:</strong> sube la cotización del proveedor. Al
                  aprobarse se libera el anticipo (40%) sin gastar de tu caja.
                </p>
                {!goalReached(selected) ? (
                  <div className="farol-world__actions">
                    <button
                      type="button"
                      className="farol-world__btn farol-world__btn--secondary"
                      disabled={busy}
                      onClick={completeGoalDemo}
                    >
                      Completar meta (solo demo)
                    </button>
                    <p className="farol-world__hint" style={{ margin: 0 }}>
                      La cotización se habilita cuando la meta está reunida (
                      {selected.itemCurrent}/{selected.itemTarget}{' '}
                      {selected.itemLabel}).
                    </p>
                  </div>
                ) : (
                  <div className="farol-world__actions">
                    <button
                      type="button"
                      className="farol-world__btn farol-world__btn--primary"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          attachQuote(
                            selected,
                            `/mocks/evidence/${selected.id}-cotizacion.pdf`,
                          ),
                          'Cotización enviada. Anticipo de etapa 1 listo en la caja segura.',
                        )
                      }
                    >
                      Enviar cotización y pedir anticipo 40%
                    </button>
                  </div>
                )}
              </>
            ) : null}

            {wizard === 2 ? (
              <>
                <p>
                  <strong>Ahora:</strong> adjunta foto de entrega (sin rostros de
                  menores) y factura. Luego el veedor confirma en el barrio.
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
                <div className="farol-world__actions">
                  <button
                    type="button"
                    className="farol-world__btn farol-world__btn--secondary"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        attachDeliveryEvidence(
                          selected,
                          'foto',
                          `/mocks/evidence/${selected.id}-entrega.jpg`,
                          'Foto de entrega',
                        ),
                        'Foto cargada. Recuerda: sin rostros identificables de niños (Ley 1581 / 1098).',
                      )
                    }
                  >
                    Subir foto de entrega
                  </button>
                  <button
                    type="button"
                    className="farol-world__btn farol-world__btn--secondary"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        attachDeliveryEvidence(
                          selected,
                          'factura',
                          `/mocks/evidence/${selected.id}-factura.pdf`,
                          'Factura de compra',
                        ),
                        'Factura cargada. Foto y factura quedan selladas para el veedor.',
                      )
                    }
                  >
                    Subir factura de compra
                  </button>
                </div>
                <p className="farol-world__hint">
                  Cuando foto y factura estén listas, cambia al modo Veedor para
                  liberar el 60% restante.
                </p>
              </>
            ) : null}

            {wizard === 3 ? (
              <p>
                Campaña verificada. El impacto quedó en el recibo público. Gracias
                por operar con caja segura por etapas.
              </p>
            ) : null}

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
                title="Movimientos de esta campaña"
                emptyHint="Cuando liberes una etapa o selles evidencia, el movimiento queda aquí para auditar."
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
