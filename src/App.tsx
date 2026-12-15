import { useMemo, useState } from 'react'
import {
  CiudadanoWorld,
  FundacionWorld,
  RoleGate,
  VeedorWorld,
} from './features/actor-worlds'
import { buildLedgerEvent } from './features/ledger/buildLedgerEvent'
import { cloneCampaign } from './features/role-actions'
import type { DonationPayload } from './features/donate-flow'
import { galapaCampaigns } from './shared/mocks/galapa'
import type { LedgerEvent } from './shared/types/ledger'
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
  const [ledger, setLedger] = useState<LedgerEvent[]>([])
  const [phase, setPhase] = useState<Phase>('gate')
  const [selectedId, setSelectedId] = useState<string>(
    galapaCampaigns[0]?.id ?? '',
  )

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0],
    [campaigns, selectedId],
  )

  function pushLedger(...events: LedgerEvent[]) {
    setLedger((prev) => [...events, ...prev])
  }

  function updateCampaign(next: Campaign) {
    setCampaigns((prev) => upsertCampaign(prev, next))
    setSelectedId(next.id)
  }

  function resetDemo() {
    setCampaigns(seedCampaigns())
    setLedger([])
    setSelectedId(galapaCampaigns[0]?.id ?? '')
    setPhase('gate')
  }

  async function handleConfirmDonation(payload: DonationPayload) {
    const current =
      campaigns.find((c) => c.id === payload.campaignId) ?? selected
    if (!current) return

    updateCampaign(applyDonation(current, payload))

    const uploaded = await uploadEvidence({
      fileName: `aporte-${payload.campaignId}.json`,
      content: JSON.stringify(payload),
      label: 'Recibo de aporte',
    })

    const receiptRef =
      uploaded.data?.publicId?.slice(0, 22) ??
      `aporte-${payload.campaignId.slice(0, 12)}`
    const publicUrl =
      uploaded.data?.gatewayUrl ??
      `https://recibo.farol.demo/comprobar/${receiptRef}`

    pushLedger(
      buildLedgerEvent({
        campaignId: payload.campaignId,
        kind: 'aporte',
        label: `Aporte de ${payload.itemsCount} ${current.itemLabel} quedó en la caja segura`,
        amountCop: payload.amountCop + payload.tipCop,
        receiptRef,
        publicUrl,
        mode: uploaded.mode,
      }),
    )
  }

  async function handleStageChange(prev: Campaign, next: Campaign) {
    const prevEvidence = prev.milestones.flatMap((m) => m.evidence)
    const nextEvidence = next.milestones.flatMap((m) => m.evidence)
    const added = nextEvidence.filter(
      (ev) => !prevEvidence.some((p) => p.id === ev.id),
    )

    if (prev.status === 'recaudando' && next.status === 'resguardo') {
      const released = await releaseEscrowStage({
        campaignId: next.id,
        stage: 1,
      })
      const evidence = await submitMilestoneEvidence({
        campaignId: next.id,
        stage: 1,
        label: 'Cotización del proveedor',
        content: JSON.stringify({ campaignId: next.id, stage: 1 }),
      })

      const amount = Math.round(next.goalCop * 0.4)
      if (released.ok && released.data) {
        pushLedger(
          buildLedgerEvent({
            campaignId: next.id,
            kind: 'liberacion_40',
            label:
              'Etapa 1 liberada: anticipo 40% para separar el pedido con cotización',
            amountCop: amount,
            receiptRef: released.data.receiptRef,
            txHash: released.data.txHash,
            explorerUrl: released.data.explorerUrl,
            publicUrl: evidence.data?.url,
            mode: released.mode,
          }),
        )
      }
      if (evidence.ok && evidence.data) {
        pushLedger(
          buildLedgerEvent({
            campaignId: next.id,
            kind: 'evidencia',
            label: 'Cotización sellada en el recibo público',
            receiptRef: evidence.data.cid.slice(0, 22),
            publicUrl: evidence.data.url,
            mode: evidence.mode,
          }),
        )
      }
      return
    }

    if (prev.status === 'resguardo' && next.status === 'verificado') {
      const evidence = await submitMilestoneEvidence({
        campaignId: next.id,
        stage: 2,
        label: 'Comprobante de entrega',
        content: JSON.stringify({ campaignId: next.id, stage: 2 }),
      })
      const released = await approveAndReleaseMilestone({
        campaignId: next.id,
        stage: 2,
      })

      if (evidence.ok && evidence.data) {
        pushLedger(
          buildLedgerEvent({
            campaignId: next.id,
            kind: 'evidencia',
            label: 'Foto y factura selladas (inalterables) para auditoría',
            receiptRef: evidence.data.cid.slice(0, 22),
            publicUrl: evidence.data.url,
            mode: evidence.mode,
          }),
        )
      }
      if (released.ok && released.data) {
        pushLedger(
          buildLedgerEvent({
            campaignId: next.id,
            kind: 'liberacion_60',
            label:
              'Etapa 2 liberada: veedor confirmó la entrega y se libera el 60% restante',
            amountCop: Math.round(next.goalCop * 0.6),
            receiptRef: released.data.receiptRef,
            txHash: released.data.txHash,
            explorerUrl: released.data.explorerUrl,
            publicUrl: evidence.data?.url ?? released.data.explorerUrl,
            mode: released.mode,
          }),
        )
      }
      return
    }

    // Evidencias nuevas sin cambio de estado (foto / factura en etapa 2).
    for (const ev of added) {
      const sealed = await submitMilestoneEvidence({
        campaignId: next.id,
        stage: 2,
        label: ev.label,
        content: JSON.stringify(ev),
      })
      if (sealed.ok && sealed.data) {
        pushLedger(
          buildLedgerEvent({
            campaignId: next.id,
            kind: 'evidencia',
            label: `${ev.label} sellada para el veedor`,
            receiptRef: sealed.data.cid.slice(0, 22),
            publicUrl: sealed.data.url,
            mode: sealed.mode,
          }),
        )
      }
    }
  }

  function handleInconsistency(campaign: Campaign, message: string) {
    pushLedger(
      buildLedgerEvent({
        campaignId: campaign.id,
        kind: 'inconsistencia',
        label: message,
        receiptRef: `retencion-${campaign.id.slice(0, 10)}-${Date.now().toString(36)}`,
        mode: 'fallback',
      }),
    )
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
          ledger={ledger}
          onSelectCampaign={(c) => setSelectedId(c.id)}
          onConfirmDonation={handleConfirmDonation}
          onChangeActor={() => setPhase('gate')}
        />
      ) : null}

      {phase === 'fundacion' ? (
        <FundacionWorld
          campaigns={campaigns}
          ledger={ledger}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onAfterStageChange={handleStageChange}
        />
      ) : null}

      {phase === 'veedor' ? (
        <VeedorWorld
          campaigns={campaigns}
          ledger={ledger}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onAfterStageChange={handleStageChange}
          onReportInconsistency={handleInconsistency}
        />
      ) : null}
    </div>
  )
}
