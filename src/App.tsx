import { useMemo, useState } from 'react'
import {
  CiudadanoWorld,
  FundacionWorld,
  RoleGate,
  VeedorWorld,
} from './features/actor-worlds'
import { FarolLogo } from './features/map/FarolLogo'
import { RotateCcw } from 'lucide-react'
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

  const storyActors: { id: Role; step: string; label: string; color: string }[] = [
    { id: 'ciudadano', step: '1', label: 'Ciudadano · Aporta', color: 'var(--brand-cayena)' },
    { id: 'fundacion', step: '2', label: 'Fundación · Opera', color: 'var(--state-resguardo)' },
    { id: 'veedor', step: '3', label: 'Veedor · Confirma', color: 'var(--state-verificado)' },
  ]

  return (
    <div className="farol-app min-h-svh bg-[var(--bg-arena)] text-[var(--ink-cafe)]">
      <header className="sticky top-0 z-[60] border-b border-[var(--border-piedra)] bg-[var(--surface-cal)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <button
            type="button"
            onClick={() => setPhase('gate')}
            className="inline-flex min-h-[40px] items-center gap-2 text-left"
            title="Volver al inicio de la historia"
          >
            <FarolLogo />
          </button>

          <nav
            aria-label="Historia de 3 actos"
            className="order-3 flex w-full items-center gap-1.5 overflow-x-auto pb-1 sm:order-2 sm:w-auto sm:pb-0"
          >
            {storyActors.map((actor) => {
              const active = phase === actor.id
              return (
                <button
                  key={actor.id}
                  type="button"
                  onClick={() => setPhase(actor.id)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition ${
                    active
                      ? 'border-[var(--ink-cafe)] bg-[var(--ink-cafe)] text-[var(--surface-cal)]'
                      : 'border-[var(--border-piedra)] bg-[var(--bg-arena)] text-[var(--ink-barro)] hover:border-[var(--ink-cafe)] hover:text-[var(--ink-cafe)]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: actor.color }}
                  />
                  <span>
                    {actor.step}. {actor.label}
                  </span>
                </button>
              )
            })}
          </nav>

          <button
            type="button"
            onClick={resetDemo}
            className="order-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-piedra)] bg-[var(--bg-arena)] px-2.5 text-xs font-bold text-[var(--ink-cafe)] transition hover:border-[var(--ink-cafe)] sm:order-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </header>

      {phase === 'gate' ? (
        <RoleGate campaigns={campaigns} onSelect={(role) => setPhase(role)} />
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
          selectedId={selected?.id ?? ''}
          ledger={ledger}
          onSelectCampaign={(c) => setSelectedId(c.id)}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onGoToActor={(role) => setPhase(role)}
          onAfterStageChange={handleStageChange}
        />
      ) : null}

      {phase === 'veedor' ? (
        <VeedorWorld
          campaigns={campaigns}
          selectedId={selected?.id ?? ''}
          ledger={ledger}
          onSelectCampaign={(c) => setSelectedId(c.id)}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onGoToActor={(role) => setPhase(role)}
          onAfterStageChange={handleStageChange}
          onReportInconsistency={handleInconsistency}
        />
      ) : null}
    </div>
  )
}
