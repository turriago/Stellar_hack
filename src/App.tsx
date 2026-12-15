import { useMemo, useState } from 'react'
import {
  CiudadanoWorld,
  FundacionWorld,
  RoleGate,
  VeedorWorld,
} from './features/actor-worlds'
import { cloneCampaign } from './features/role-actions'
import type { DonationPayload } from './features/donate-flow'
import { galapaCampaigns } from './shared/mocks/galapa'
import type { Campaign, Role } from './shared/types/campaign'
import {
  approveAndReleaseMilestone,
  releaseEscrowStage,
  submitMilestoneEvidence,
  uploadEvidence,
} from './services'

type Phase = 'gate' | Role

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
  const [phase, setPhase] = useState<Phase>('gate')
  const [selectedId, setSelectedId] = useState<string>(
    galapaCampaigns[0]?.id ?? '',
  )

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0],
    [campaigns, selectedId],
  )

  function updateCampaign(next: Campaign) {
    setCampaigns((prev) => upsertCampaign(prev, next))
    setSelectedId(next.id)
  }

  function resetDemo() {
    setCampaigns(seedCampaigns())
    setSelectedId(galapaCampaigns[0]?.id ?? '')
    setPhase('gate')
  }

  async function handleConfirmDonation(payload: DonationPayload) {
    const current =
      campaigns.find((c) => c.id === payload.campaignId) ?? selected
    if (!current) return
    updateCampaign(applyDonation(current, payload))
    void uploadEvidence({
      fileName: `aporte-${payload.campaignId}.json`,
      content: JSON.stringify(payload),
      label: 'Recibo de aporte',
    })
  }

  function handleStageChange(prev: Campaign, next: Campaign) {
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

  const roleLabel =
    phase === 'ciudadano'
      ? 'Ciudadano'
      : phase === 'fundacion'
        ? 'Fundación'
        : phase === 'veedor'
          ? 'Veedor'
          : null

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
          {roleLabel ? ` · ${roleLabel}` : ''}
        </span>
        <button
          type="button"
          onClick={resetDemo}
          className="min-h-11 rounded-lg border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-3 text-[12px] font-bold text-[var(--ink-cafe)]"
        >
          Reiniciar demo
        </button>
      </div>

      {phase === 'gate' ? (
        <RoleGate onSelect={(role) => setPhase(role)} />
      ) : null}

      {phase === 'ciudadano' ? (
        <CiudadanoWorld
          campaigns={campaigns}
          selectedId={selected?.id ?? ''}
          onSelectCampaign={(c) => setSelectedId(c.id)}
          onConfirmDonation={handleConfirmDonation}
          onChangeActor={() => setPhase('gate')}
        />
      ) : null}

      {phase === 'fundacion' ? (
        <FundacionWorld
          campaigns={campaigns}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onAfterStageChange={handleStageChange}
        />
      ) : null}

      {phase === 'veedor' ? (
        <VeedorWorld
          campaigns={campaigns}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onAfterStageChange={handleStageChange}
        />
      ) : null}
    </div>
  )
}
