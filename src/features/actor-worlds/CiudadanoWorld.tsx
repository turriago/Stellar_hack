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
  onChangeActor?: () => void
}

type View = 'map' | 'campaign'

export function CiudadanoWorld({
  campaigns,
  selectedId,
  ledger,
  onSelectCampaign,
  onConfirmDonation,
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
      </div>
    )
  }

  return (
    <div className="w-full text-[var(--ink-cafe)]">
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
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-10">
          <CampaignPanel
            campaign={selected}
            onBack={() => setView('map')}
            onDonateClick={() => setDonateOpen(true)}
            onInspectReceipt={(url) => {
              if (url && url !== '#') {
                window.open(url, '_blank', 'noopener,noreferrer')
              }
            }}
          />

          <div className="px-4 sm:px-6">
            <CajaSeguraLedger
              events={campaignLedger}
              title="Tu seguimiento de la caja segura"
              emptyHint="Cuando aportes, verás aquí el recibo público de tu aporte y las liberaciones por etapa."
            />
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
