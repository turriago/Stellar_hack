import { useMemo, useState } from 'react'
import {
  CiudadanoWorld,
  FundacionWorld,
  RoleGate,
  VeedorWorld,
} from './features/actor-worlds'
import { HERO_CAMPAIGN_ID } from './features/actor-worlds/demoMission'
import type { LastProof } from './features/actor-worlds/proof'
import { buildLedgerEvent } from './features/ledger/buildLedgerEvent'
import { cloneCampaign } from './features/role-actions'
import type { DonationPayload } from './features/donate-flow'
import { galapaCampaigns } from './shared/mocks/galapa'
import type { LedgerEvent } from './shared/types/ledger'
import type { Campaign, Role } from './shared/types/campaign'
import {
  approveAndReleaseMilestone,
  getCajaNetworkMode,
  recordDonationPayment,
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
  const [selectedId, setSelectedId] = useState<string>(HERO_CAMPAIGN_ID)
  const [lastProof, setLastProof] = useState<LastProof | null>(null)

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) ?? campaigns[0],
    [campaigns, selectedId],
  )

  const network = useMemo(() => getCajaNetworkMode(), [])

  function pushLedger(...events: LedgerEvent[]) {
    setLedger((prev) => [...events, ...prev])
  }

  function updateCampaign(next: Campaign) {
    setCampaigns((prev) => upsertCampaign(prev, next))
    setSelectedId(next.id)
  }

  function enterRole(role: Role) {
    setSelectedId(HERO_CAMPAIGN_ID)
    setPhase(role)
  }

  function resetDemo() {
    setCampaigns(seedCampaigns())
    setLedger([])
    setLastProof(null)
    setSelectedId(HERO_CAMPAIGN_ID)
    setPhase('gate')
  }

  async function handleConfirmDonation(payload: DonationPayload) {
    const current =
      campaigns.find((c) => c.id === payload.campaignId) ?? selected
    if (!current) return

    updateCampaign(applyDonation(current, payload))

    const payment = await recordDonationPayment({
      campaignId: payload.campaignId,
      itemsCount: payload.itemsCount,
      amountCop: payload.amountCop + payload.tipCop,
    })

    const uploaded = await uploadEvidence({
      fileName: `aporte-${payload.campaignId}.json`,
      content: JSON.stringify({ payload, payment: payment.data }),
      label: 'Recibo de aporte',
    })

    const receiptRef =
      payment.data?.receiptRef ??
      uploaded.data?.publicId?.slice(0, 22) ??
      `aporte-${payload.campaignId.slice(0, 12)}`

    const publicUrl =
      payment.data?.explorerUrl ??
      uploaded.data?.gatewayUrl ??
      `https://recibo.farol.demo/comprobar/${receiptRef}`

    pushLedger(
      buildLedgerEvent({
        campaignId: payload.campaignId,
        kind: 'aporte',
        label: `Aporte de ${payload.itemsCount} ${current.itemLabel} quedó en la caja segura`,
        amountCop: payload.amountCop + payload.tipCop,
        receiptRef,
        txHash: payment.data?.txHash,
        explorerUrl: payment.data?.explorerUrl,
        publicUrl,
        mode: payment.mode,
      }),
    )

    if (payment.data?.explorerUrl) {
      setLastProof({
        title: 'Aporte registrado',
        detail: payment.mode === 'live'
          ? 'Tu aporte entró a la caja en la red de pruebas.'
          : 'Aporte simulado (listo para demo sin red).',
        explorerUrl: payment.data.explorerUrl,
        live: payment.mode === 'live',
      })
    }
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
            publicUrl: released.data.explorerUrl,
            mode: released.mode,
          }),
        )
        setLastProof({
          title: 'Anticipo 40% liberado',
          detail:
            released.mode === 'live'
              ? 'La caja liberó el anticipo en la red de pruebas.'
              : 'Anticipo simulado (demo estable).',
          explorerUrl: released.data.explorerUrl,
          live: released.mode === 'live',
        })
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
            publicUrl: released.data.explorerUrl,
            mode: released.mode,
          }),
        )
        setLastProof({
          title: 'Remanente 60% liberado',
          detail:
            released.mode === 'live'
              ? 'El veedor confirmó y la caja liberó el remanente en la red.'
              : 'Liberación simulada (demo estable).',
          explorerUrl: released.data.explorerUrl,
          live: released.mode === 'live',
        })
      }
      return
    }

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

  const netLive = network.liberacionesLive || network.aportesLive

  return (
    <div className="farol-app min-h-svh">
      {phase === 'gate' ? (
        <RoleGate
          onSelect={enterRole}
          onStartStory={() => enterRole('ciudadano')}
          onReset={resetDemo}
          networkLabel={network.label}
          networkLive={netLive}
        />
      ) : null}

      {phase === 'ciudadano' ? (
        <CiudadanoWorld
          campaigns={campaigns}
          selectedId={selected?.id ?? HERO_CAMPAIGN_ID}
          ledger={ledger}
          lastProof={lastProof}
          networkLabel={network.label}
          networkLive={netLive}
          onSelectCampaign={(c) => setSelectedId(c.id)}
          onConfirmDonation={handleConfirmDonation}
          onChangeActor={() => setPhase('gate')}
          onSelectRole={enterRole}
        />
      ) : null}

      {phase === 'fundacion' ? (
        <FundacionWorld
          campaigns={campaigns}
          ledger={ledger}
          lastProof={lastProof}
          networkLabel={network.label}
          networkLive={netLive}
          focusCampaignId={HERO_CAMPAIGN_ID}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onSelectRole={enterRole}
          onAfterStageChange={handleStageChange}
        />
      ) : null}

      {phase === 'veedor' ? (
        <VeedorWorld
          campaigns={campaigns}
          ledger={ledger}
          lastProof={lastProof}
          networkLabel={network.label}
          networkLive={netLive}
          onUpdateCampaign={updateCampaign}
          onChangeActor={() => setPhase('gate')}
          onSelectRole={enterRole}
          onGoToFundacion={() => enterRole('fundacion')}
          onAfterStageChange={handleStageChange}
          onReportInconsistency={handleInconsistency}
        />
      ) : null}
    </div>
  )
}
