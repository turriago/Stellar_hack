import { useMemo, useState } from 'react'
import { AtlanticoMap } from './features/map'
import { CampaignPanel } from './features/campaign-panel'
import { DonateModal, type DonationPayload } from './features/donate-flow'
import { RoleActionsPanel, cloneCampaign } from './features/role-actions'
import { galapaCampaigns } from './shared/mocks/galapa'
import type { Campaign } from './shared/types/campaign'
import {
  approveAndReleaseMilestone,
  releaseEscrowStage,
  submitMilestoneEvidence,
  uploadEvidence,
} from './services'

type Screen = 'map' | 'campaign'

function seedCampaigns(): Campaign[] {
  return galapaCampaigns.map(cloneCampaign)
}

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
  return next
}

export default function App() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(seedCampaigns)
  const [selectedId, setSelectedId] = useState<string>(
    galapaCampaigns[0]?.id ?? '',
  )
  const [screen, setScreen] = useState<Screen>('map')
  const [donateOpen, setDonateOpen] = useState(false)
  const [shareQrSignal, setShareQrSignal] = useState(0)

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

  function resetDemo() {
    setCampaigns(seedCampaigns())
    setSelectedId(galapaCampaigns[0]?.id ?? '')
    setScreen('map')
    setDonateOpen(false)
    setShareQrSignal(0)
  }

  async function handleConfirmDonation(payload: DonationPayload) {
    if (!selected) return
    const next = applyDonation(selected, payload)
    updateSelected(next)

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
      void submitMilestoneEvidence({
        campaignId: next.id,
        stage: 1,
        label: 'Cotización del proveedor',
        content: JSON.stringify({ campaignId: next.id, stage: 1 }),
      })
    }

    if (prev.status === 'resguardo' && next.status === 'verificado') {
      void approveAndReleaseMilestone({ campaignId: next.id, stage: 2 })
      void submitMilestoneEvidence({
        campaignId: next.id,
        stage: 2,
        label: 'Comprobante de entrega',
        content: JSON.stringify({ campaignId: next.id, stage: 2 }),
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
      <div
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, var(--brand-cayena) 0%, var(--state-resguardo) 50%, var(--state-verificado) 100%)',
        }}
        aria-hidden
      />

      <div className="sticky top-0 z-[60] flex items-center justify-between gap-2 border-b border-[var(--border-piedra)] bg-[var(--surface-cal)]/95 px-3 py-2 backdrop-blur-sm">
        <span
          className="text-[11px] font-semibold tracking-wide text-[var(--ink-barro)]"
          style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}
        >
          Modo Demo — Stellar Testnet
        </span>
        <button
          type="button"
          onClick={resetDemo}
          className="min-h-11 rounded-lg border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-3 text-[12px] font-bold text-[var(--ink-cafe)]"
        >
          Reiniciar demo
        </button>
      </div>

      {screen === 'map' ? (
        <AtlanticoMap
          campaigns={campaigns}
          selectedCampaignId={selected.id}
          onSelectCampaign={selectCampaign}
          onOpenCampaign={openCampaign}
        />
      ) : (
        <div className="mx-auto flex min-h-[calc(100svh-3rem)] w-full max-w-md flex-col gap-4 pb-8">
          <CampaignPanel
            campaign={selected}
            openShareSignal={shareQrSignal}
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
              onDonate={() => setDonateOpen(true)}
              onShareQr={() => setShareQrSignal((n) => n + 1)}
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
