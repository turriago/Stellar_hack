import { useMemo, useState } from 'react'
import type { Campaign } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import { AtlanticoMap } from '../map'
import { CampaignPanel } from '../campaign-panel'
import { DonateModal, type DonationPayload } from '../donate-flow'
import { CajaSeguraLedger } from '../ledger'

export interface CiudadanoWorldProps {
  campaigns: Campaign[]
  selectedId: string
  ledger: LedgerEvent[]
  onSelectCampaign: (campaign: Campaign) => void
  onConfirmDonation: (payload: DonationPayload) => void | Promise<void>
  onChangeActor: () => void
}

type View = 'map' | 'campaign'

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

  const selected =
    campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  if (!selected) {
    return (
      <div className="farol-world__body">
        <p className="farol-world__hint">No hay campañas para explorar.</p>
        <button type="button" className="farol-world__link" onClick={onChangeActor}>
          Cambiar de actor
        </button>
      </div>
    )
  }

  return (
    <div className="farol-world" style={{ maxWidth: '100%' }}>
      <div className="farol-world__bar">
        <div>
          <p className="farol-world__bar-title">Modo ciudadano</p>
          <p className="farol-world__bar-meta">
            Explorar · Aportar · Comprobar recibo
          </p>
        </div>
        <button type="button" className="farol-world__link" onClick={onChangeActor}>
          Cambiar actor
        </button>
      </div>

      {view === 'map' ? (
        <AtlanticoMap
          campaigns={campaigns}
          selectedCampaignId={selected.id}
          onSelectCampaign={onSelectCampaign}
          onOpenCampaign={(c) => {
            onSelectCampaign(c)
            setView('campaign')
          }}
        />
      ) : (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 pb-8">
          <CampaignPanel
            campaign={selected}
            onBack={() => setView('map')}
            onDonateClick={() => setDonateOpen(true)}
            onInspectReceipt={(url) => {
              window.open(url, '_blank', 'noopener,noreferrer')
            }}
          />

          <div className="px-4">
            <CajaSeguraLedger
              events={campaignLedger}
              title="Tu seguimiento de la caja"
              emptyHint="Cuando aportes, verás aquí el recibo de la caja segura. Luego aparecerán las liberaciones de etapa."
            />
            <p className="farol-world__hint" style={{ marginTop: '0.75rem' }}>
              En este modo solo donas y auditas. La fundación y el veedor
              trabajan en sus propios espacios.
            </p>
          </div>
        </div>
      )}

      <DonateModal
        campaign={selected}
        isOpen={donateOpen}
        onClose={() => setDonateOpen(false)}
        onConfirmDonation={onConfirmDonation}
      />
    </div>
  )
}
