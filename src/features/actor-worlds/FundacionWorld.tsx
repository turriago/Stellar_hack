import { useMemo, useState } from 'react'
import type { Campaign } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  attachDeliveryEvidence,
  attachQuote,
  cloneCampaign,
  createLaborZone,
  formatCop,
  statusLabel,
} from '../role-actions'
import { AtlanticoMap } from '../map'
import { CajaSeguraLedger } from '../ledger'
import './actor-worlds.css'

export interface FundacionWorldProps {
  campaigns: Campaign[]
  ledger: LedgerEvent[]
  focusCampaignId?: string
  missionHint?: string
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor: () => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
}

type Step = 'list' | 'detail' | 'mark'

const MUNICIPIOS = ['Barranquilla', 'Galapa', 'Soledad', 'Malambo', 'Puerto Colombia']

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
  focusCampaignId,
  missionHint,
  onUpdateCampaign,
  onChangeActor: _onChangeActor,
  onAfterStageChange,
}: FundacionWorldProps) {
  const [step, setStep] = useState<Step>(() =>
    focusCampaignId ? 'detail' : 'list',
  )
  const [selectedId, setSelectedId] = useState<string | null>(
    () => focusCampaignId ?? null,
  )
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ kind: 'ok' | 'error'; message: string } | null>(
    null,
  )
  const [laborTitle, setLaborTitle] = useState('Labor comunitaria en el barrio')
  const [laborMunicipality, setLaborMunicipality] = useState('Barranquilla')
  const [laborNeighborhood, setLaborNeighborhood] = useState('')
  const [laborItemLabel, setLaborItemLabel] = useState('kits')
  const [laborTarget, setLaborTarget] = useState(30)
  const [laborGoalCop, setLaborGoalCop] = useState(900_000)
  const [draftCoords, setDraftCoords] = useState<{
    lat: number
    lng: number
  } | null>(null)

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

  function publishLaborZone() {
    if (!draftCoords) {
      setToast({
        kind: 'error',
        message: 'Marca un punto en el mapa o usa tu ubicación.',
      })
      return
    }

    const labor = createLaborZone({
      title: laborTitle,
      municipality: laborMunicipality,
      neighborhood: laborNeighborhood || 'Zona marcada',
      itemLabel: laborItemLabel,
      itemTarget: laborTarget,
      goalCop: laborGoalCop,
      coordinates: draftCoords,
    })

    onUpdateCampaign(labor)
    setSelectedId(labor.id)
    setStep('detail')
    setDraftCoords(null)
    setToast({
      kind: 'ok',
      message:
        'Labor publicada en el mapa. Los vecinos ya ven el punto en esa zona.',
    })
  }

  return (
    <div className="farol-world" style={{ maxWidth: step === 'mark' ? '100%' : undefined }}>
      <div className="farol-world__body" style={{ maxWidth: step === 'mark' ? '72rem' : undefined }}>
        {step === 'mark' ? (
          <>
            <button
              type="button"
              className="farol-world__btn farol-world__btn--secondary"
              style={{ marginBottom: '0.85rem' }}
              onClick={() => {
                setStep('list')
                setDraftCoords(null)
                setToast(null)
              }}
            >
              ← Volver
            </button>
            <p className="farol-world__kicker">Marcar labor en el mapa</p>
            <p className="farol-world__hint">
              Los círculos de Galapa, Soledad y Barranquilla no se mueven. Tú
              creas un punto nuevo para que la gente sepa que habrá una labor
              en esa zona.
            </p>

            <div className="farol-world__form">
              <label className="farol-world__field">
                <span>Qué van a hacer</span>
                <input
                  value={laborTitle}
                  onChange={(e) => setLaborTitle(e.target.value)}
                  placeholder="Ej. Mercados para Suroccidente"
                />
              </label>
              <label className="farol-world__field">
                <span>Municipio</span>
                <select
                  value={laborMunicipality}
                  onChange={(e) => setLaborMunicipality(e.target.value)}
                >
                  {MUNICIPIOS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label className="farol-world__field">
                <span>Barrio o referencia</span>
                <input
                  value={laborNeighborhood}
                  onChange={(e) => setLaborNeighborhood(e.target.value)}
                  placeholder="Ej. La Paz, Villa Olímpica…"
                />
              </label>
              <div className="farol-world__field-row">
                <label className="farol-world__field">
                  <span>Unidades</span>
                  <input
                    type="number"
                    min={1}
                    value={laborTarget}
                    onChange={(e) => setLaborTarget(Number(e.target.value) || 1)}
                  />
                </label>
                <label className="farol-world__field">
                  <span>Tipo</span>
                  <input
                    value={laborItemLabel}
                    onChange={(e) => setLaborItemLabel(e.target.value)}
                    placeholder="kits, juguetes…"
                  />
                </label>
                <label className="farol-world__field">
                  <span>Meta COP</span>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={laborGoalCop}
                    onChange={(e) =>
                      setLaborGoalCop(Number(e.target.value) || 0)
                    }
                  />
                </label>
              </div>
            </div>

            <AtlanticoMap
              campaigns={campaigns}
              selectedCampaignId={selectedId ?? campaigns[0]?.id}
              placeLaborMode
              draftCoords={draftCoords}
              onPickLaborLocation={setDraftCoords}
              onSelectCampaign={(c) => setSelectedId(c.id)}
            />

            <div className="farol-world__actions" style={{ marginTop: '1rem' }}>
              <button
                type="button"
                className="farol-world__btn farol-world__btn--primary"
                disabled={!draftCoords}
                onClick={publishLaborZone}
              >
                Publicar labor en el mapa
              </button>
              {draftCoords ? (
                <p className="farol-world__hint" style={{ margin: 0 }}>
                  Punto listo: {draftCoords.lat.toFixed(5)},{' '}
                  {draftCoords.lng.toFixed(5)}
                </p>
              ) : null}
            </div>

            {toast ? (
              <div
                className={`farol-world__toast farol-world__toast--${toast.kind}`}
                role="status"
              >
                {toast.message}
              </div>
            ) : null}
          </>
        ) : null}

        {step === 'list' || (step === 'detail' && !selected) ? (
          <>
            <p className="farol-world__kicker">
              Fundación · Cotización y evidencias
            </p>
            {missionHint ? (
              <p className="farol-world__hint">
                <strong>Ahora:</strong> {missionHint}
              </p>
            ) : (
              <p className="farol-world__hint">
                Opera campañas existentes o marca una labor nueva en el mapa.
                Aquí no se dona: operas la caja segura por etapas.
              </p>
            )}
            <button
              type="button"
              className="farol-world__btn farol-world__btn--primary"
              style={{ width: '100%', marginBottom: '0.85rem' }}
              onClick={() => {
                setStep('mark')
                setDraftCoords(null)
                setToast(null)
              }}
            >
              Marcar labor en el mapa
            </button>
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
                    <span
                      className={`farol-world__badge farol-world__badge--${c.kind === 'labor' ? 'labor' : c.status}`}
                    >
                      {statusLabel(c.status, c.kind)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {step === 'detail' && selected ? (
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
                            `/mocks/evidence/${selected.id}-cotizacion.html`,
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
                          `/mocks/evidence/${selected.id}-factura.html`,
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
        ) : null}
      </div>
    </div>
  )
}
