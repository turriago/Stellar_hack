import { useMemo, useState } from 'react'
import { AtlanticoMap } from './features/map'
import { CampaignPanel } from './features/campaign-panel'
import { DonateModal, type DonationPayload } from './features/donate-flow'
import { RoleActionsPanel, cloneCampaign } from './features/role-actions'
import { galapaCampaigns } from './shared/mocks/galapa'
import type { Campaign } from './shared/types/campaign'
import { releaseEscrowStage, uploadEvidence } from './services'

type Screen = 'map' | 'campaign'

function upsertCampaign(list: Campaign[], next: Campaign): Campaign[] {
  const exists = list.some((c) => c.id === next.id)
  if (!exists) return [...list, next]
  return list.map((c) => (c.id === next.id ? next : c))
}

function applyDonation(campaign: Campaign, payload: DonationPayload): Campaign {
  const next = cloneCampaign(campaign)
  next.raisedCop = Math.min(next.goalCop, next.raisedCop + payload.amountCop)
  next.itemCurrent = Math.min(
    next.itemTarget,
    next.itemCurrent + payload.itemsCount,
  )
  if (next.raisedCop >= next.goalCop || next.itemCurrent >= next.itemTarget) {
    // Meta lista; la fundación libera etapa 1 con cotización desde roles.
  }
  return next
}

export default function App() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    galapaCampaigns.map(cloneCampaign),
  )
  const [selectedId, setSelectedId] = useState<string>(
    galapaCampaigns[0]?.id ?? '',
  )
  const [screen, setScreen] = useState<Screen>('map')
  const [donateOpen, setDonateOpen] = useState(false)

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0],
    [campaigns, selectedId],
  )

  function selectCampaign(campaign: Campaign) {
    setSelectedId(campaign.id)
  }

  function openCampaign(campaign: Campaign) {
    setSelectedId(campaign.id)
    setScreen('campaign')
  }

  function updateSelected(next: Campaign) {
    setCampaigns((prev) => upsertCampaign(prev, next))
    setSelectedId(next.id)
  }

  async function handleConfirmDonation(payload: DonationPayload) {
    if (!selected) return
    const next = applyDonation(selected, payload)
    updateSelected(next)

    // Best-effort: sella un recibo público (fallback mock si no hay Pinata).
    void uploadEvidence({
      fileName: `aporte-${payload.campaignId}.json`,
      content: JSON.stringify(payload),
      label: 'Recibo de aporte',
    })
  }

  async function handleCampaignFromRoles(next: Campaign) {
    const prev = campaigns.find((c) => c.id === next.id)
    updateSelected(next)

    if (!prev) return

    if (prev.status === 'recaudando' && next.status === 'resguardo') {
      void releaseEscrowStage({ campaignId: next.id, stage: 1 })
      void uploadEvidence({
        fileName: `cotizacion-${next.id}.json`,
        content: JSON.stringify({ campaignId: next.id, stage: 1 }),
        label: 'Cotización del proveedor',
      })
    }

    if (prev.status === 'resguardo' && next.status === 'verificado') {
      void releaseEscrowStage({ campaignId: next.id, stage: 2 })
      void uploadEvidence({
        fileName: `entrega-${next.id}.json`,
        content: JSON.stringify({ campaignId: next.id, stage: 2 }),
        label: 'Comprobante de entrega',
      })
    }
  }

  if (!selected) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[var(--bg-arena)] text-[var(--ink-cafe)]">
        No hay campañas para mostrar.
      </div>
    )
  }

  return (
    <div className="farol-app min-h-svh bg-[var(--bg-arena)] text-[var(--ink-cafe)]">
      {screen === 'map' ? (
        <AtlanticoMap
          campaigns={campaigns}
          selectedCampaignId={selected.id}
          onSelectCampaign={selectCampaign}
          onOpenCampaign={openCampaign}
        />
      ) : (
        <div className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-4 pb-8">
          <CampaignPanel
            campaign={selected}
            onBack={() => setScreen('map')}
            onDonateClick={() => setDonateOpen(true)}
            onInspectReceipt={(url) => {
              window.open(url, '_blank', 'noopener,noreferrer')
            }}
          />

          <div className="px-4">
            <RoleActionsPanel
              key={`${selected.id}-${selected.status}-${selected.itemCurrent}-${selected.raisedCop}`}
              campaign={selected}
              onCampaignChange={handleCampaignFromRoles}
            />
          </div>
        </div>
      )}

      <DonateModal
        campaign={selected}
        isOpen={donateOpen}
        onClose={() => setDonateOpen(false)}
        onConfirmDonation={handleConfirmDonation}
      />
    </div>
  )
}
