import { useEffect, useMemo, useState } from 'react'
import type { Campaign, CampaignStatus } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import { AtlanticoMap } from '../map'
import { CampaignPanel } from '../campaign-panel'
import { DonateModal, type DonationPayload } from '../donate-flow'
import { CajaSeguraLedger } from '../ledger'
import '../../shared/styles/atlas.css'

export interface CiudadanoWorldProps {
  campaigns: Campaign[]
  selectedId: string
  ledger: LedgerEvent[]
  missionHint?: string
  onSelectCampaign: (campaign: Campaign) => void
  onConfirmDonation: (payload: DonationPayload) => void | Promise<void>
  onChangeActor: () => void
}

type View = 'map' | 'campaign'

const INK: Record<CampaignStatus, string> = {
  recaudando: '#E69F00',
  resguardo: '#0D6E7A',
  verificado: '#1A7F4B',
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')} COP`

export function CiudadanoWorld({
  campaigns,
  selectedId,
  ledger,
  onSelectCampaign,
  onConfirmDonation,
  onChangeActor,
}: CiudadanoWorldProps) {
  const [view, setView] = useState<View>('map')
  const [donateOpen, setDonateOpen] = useState(false)
  const [focusLedger, setFocusLedger] = useState(false)

  const selected =
    campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  const pct = selected
    ? Math.min(
        100,
        Math.round(
          (selected.raisedCop / Math.max(1, selected.goalCop)) * 100,
        ),
      )
    : 0

  const ink =
    selected?.kind === 'labor'
      ? '#D94E28'
      : selected
        ? INK[selected.status]
        : INK.recaudando

  useEffect(() => {
    if (view !== 'campaign' || !focusLedger) return
    const node = document.getElementById('farol-bitacora')
    node?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [view, focusLedger, campaignLedger.length])

  async function handleConfirmDonation(payload: DonationPayload) {
    await onConfirmDonation(payload)
    setDonateOpen(false)
    setFocusLedger(true)
    setView('campaign')
  }

  if (!selected) {
    return (
      <div className="farol-world__body">
        <p className="farol-world__hint">No hay campañas para explorar.</p>
        <button type="button" className="atlas-link" onClick={onChangeActor}>
          Cambiar de actor
        </button>
      </div>
    )
  }

  if (view === 'campaign') {
    return (
      <div className="atlas-detail">
        <CampaignPanel
          campaign={selected}
          onBack={() => {
            setFocusLedger(false)
            setView('map')
          }}
          onDonateClick={() => setDonateOpen(true)}
          onInspectReceipt={(url) => {
            window.open(url, '_blank', 'noopener,noreferrer')
          }}
        />
        <div
          id="farol-bitacora"
          className={`mx-auto max-w-5xl px-4 pb-10 ${
            focusLedger
              ? 'ring-2 ring-[var(--state-resguardo)] ring-offset-2 ring-offset-[var(--bg-arena)]'
              : ''
          }`}
        >
          <CajaSeguraLedger
            events={campaignLedger}
            title="Bitácora de la caja"
            emptyHint="Cuando aportes, el recibo aparece aquí."
          />
        </div>
        <DonateModal
          campaign={selected}
          isOpen={donateOpen}
          onClose={() => setDonateOpen(false)}
          onConfirmDonation={handleConfirmDonation}
        />
      </div>
    )
  }

  return (
    <div
      className="atlas-stage"
      style={{ ['--atlas-ink' as string]: ink }}
    >
      <div className="atlas-stage__map">
        <AtlanticoMap
          layout="atlas"
          campaigns={campaigns}
          selectedCampaignId={selected.id}
          onSelectCampaign={onSelectCampaign}
          onOpenCampaign={(c) => {
            onSelectCampaign(c)
            setFocusLedger(false)
            setView('campaign')
          }}
        />
      </div>

      <div className="atlas-crosshair" aria-hidden />
      <span className="atlas-edge atlas-edge--tl">Atlántico</span>
      <span className="atlas-edge atlas-edge--br">
        {selected.coordinates.lat.toFixed(2)}° N ·{' '}
        {Math.abs(selected.coordinates.lng).toFixed(2)}° W
      </span>

      <div className="atlas-sheet">
        <div className="atlas-sheet__grab" aria-hidden />
        <div className="atlas-sheet__body">
          <p className="atlas-kicker">
            {selected.municipality} · {selected.neighborhood}
          </p>
          <h2 className="atlas-title">{selected.title}</h2>
          <p className="atlas-meta">
            {selected.status === 'recaudando'
              ? 'Aporta por unidades. El dinero queda en caja segura hasta las etapas.'
              : selected.status === 'resguardo'
                ? 'En caja segura: cotización y compra en curso.'
                : 'Entrega verificada en territorio.'}
          </p>

          <div className="atlas-inkbar" aria-hidden>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="atlas-stats">
            <span>
              {selected.itemCurrent} / {selected.itemTarget}{' '}
              {selected.itemLabel}
            </span>
            <span>
              {formatCop(selected.raisedCop)} · {pct}%
            </span>
          </div>

          <div className="atlas-actions">
            <button
              type="button"
              className="civic-btn civic-btn--block"
              onClick={() => setDonateOpen(true)}
            >
              Aportar ahora
            </button>
            <button
              type="button"
              className="atlas-link"
              onClick={() => {
                setFocusLedger(false)
                setView('campaign')
              }}
            >
              Ver etapas y evidencias →
            </button>
          </div>
        </div>
      </div>

      <DonateModal
        campaign={selected}
        isOpen={donateOpen}
        onClose={() => setDonateOpen(false)}
        onConfirmDonation={handleConfirmDonation}
      />
    </div>
  )
}
