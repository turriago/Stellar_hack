import { useMemo, useState } from 'react'
import type { Campaign, Role } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  approveDelivery,
  canApprove,
  formatCop,
  reportInconsistency,
} from '../role-actions'
import { CajaSeguraLedger } from '../ledger'
import { ActorShell, type ActorStep } from './ActorShell'
import { ProofCard } from './ProofCard'
import type { LastProof } from './proof'
import { HERO_CAMPAIGN_ID } from './demoMission'

export interface VeedorWorldProps {
  campaigns: Campaign[]
  ledger: LedgerEvent[]
  missionHint?: string
  lastProof?: LastProof | null
  networkLabel?: string
  networkLive?: boolean
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor: () => void
  onSelectRole: (role: Role) => void
  onGoToFundacion?: () => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
  onReportInconsistency?: (campaign: Campaign, message: string) => void
}

type Outcome = 'acta' | 'liberar' | 'retener'

export function VeedorWorld({
  campaigns,
  ledger,
  lastProof,
  networkLabel,
  networkLive,
  onUpdateCampaign,
  onSelectRole,
  onAfterStageChange,
  onReportInconsistency,
}: VeedorWorldProps) {
  const hero =
    campaigns.find((c) => c.id === HERO_CAMPAIGN_ID) ??
    campaigns.find((c) => canApprove(c)) ??
    campaigns[0] ??
    null

  const [outcome, setOutcome] = useState<Outcome>(() =>
    hero?.status === 'verificado' ? 'liberar' : 'acta',
  )
  const [motivo, setMotivo] = useState('')
  const [busy, setBusy] = useState(false)
  const [retained, setRetained] = useState(false)

  const remanente60 = hero ? Math.round(hero.goalCop * 0.6) : 0
  const anticipo40 = hero ? Math.round(hero.goalCop * 0.4) : 0

  const ready = hero ? canApprove(hero) : false
  const hasEvidence = useMemo(() => {
    if (!hero) return false
    const m = hero.milestones[1]
    if (!m) return false
    return (
      m.evidence.some((e) => e.kind === 'foto') &&
      m.evidence.some((e) => e.kind === 'factura')
    )
  }, [hero])

  const steps: ActorStep[] = [
    {
      id: 1,
      label: 'Acta',
      tag: 'Acta',
      mission: 'Revisa evidencias antes de soltar el 60%.',
    },
    {
      id: 2,
      label: 'Liberar',
      tag: 'Liberar',
      mission: 'Confirmaste: se liberó el 60%.',
      disabled: outcome !== 'liberar' && hero?.status !== 'verificado',
    },
    {
      id: 3,
      label: 'Retener',
      tag: 'Retener',
      mission: 'Retienes con causa: el 60% no sale.',
      disabled: outcome !== 'retener' && !retained,
    },
  ]

  const activeStep =
    outcome === 'liberar' ? 2 : outcome === 'retener' ? 3 : 1

  async function confirmLiberar() {
    if (!hero || busy) return
    setBusy(true)
    try {
      const result = approveDelivery(hero)
      if (!result.ok) {
        // Demo: if evidence missing, still allow walkthrough only when resguardo
        if (hero.status === 'resguardo' && hasEvidence) {
          // already handled
        }
        return
      }
      onUpdateCampaign(result.campaign)
      await onAfterStageChange?.(hero, result.campaign)
      setOutcome('liberar')
    } finally {
      setBusy(false)
    }
  }

  function goRetenerForm() {
    setOutcome('retener')
  }

  function confirmRetener() {
    if (!hero || !motivo.trim()) return
    const { campaign, message } = reportInconsistency(hero)
    onUpdateCampaign(campaign)
    onReportInconsistency?.(campaign, `${message} Motivo: ${motivo.trim()}`)
    setRetained(true)
  }

  if (!hero) return null

  return (
    <ActorShell
      role="veedor"
      roleLabel="veedor"
      steps={steps}
      activeStep={activeStep}
      onStepChange={(id) => {
        if (id === 1) setOutcome('acta')
        if (id === 2 && (outcome === 'liberar' || hero.status === 'verificado'))
          setOutcome('liberar')
        if (id === 3 && (outcome === 'retener' || retained))
          setOutcome('retener')
      }}
      onSelectRole={onSelectRole}
      networkLabel={networkLabel}
      networkLive={networkLive}
    >
      {outcome === 'acta' ? (
        <section className="step-panel scene scene--veedor-acta">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Acta</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              ¿Llegó lo prometido al barrio? Revisa la evidencia y decide:
              liberar el 60% o retener con motivo.
            </p>
            <p className="entrega-ley" role="note">
              Ley 1581: la foto no debe mostrar rostros identificables de
              niños.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Evidencia recibida</h2>
                <p>
                  Galapa · remanente {formatCop(remanente60)} (60%) retenido
                </p>
              </div>
              <div className="dossier__body">
                <div className="evidence-grid">
                  <div className="evidence-card">
                    {hasEvidence ? 'Foto de entrega ✓' : 'Foto de entrega (pendiente)'}
                  </div>
                  <div className="evidence-card evidence-card--invoice">
                    Factura · {formatCop(hero.goalCop)}
                  </div>
                </div>
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Campaña</th>
                      <td>
                        {hero.itemTarget} {hero.itemLabel} · {hero.municipality}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Lugar</th>
                      <td>
                        Coliseo Municipal · {hero.neighborhood}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Anticipo 40%</th>
                      <td>
                        {hero.status !== 'recaudando'
                          ? `✓ Ya liberado (${formatCop(anticipo40)})`
                          : '○ Aún no'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Remanente 60%</th>
                      <td>
                        <span
                          className="status-dot status-dot--resguardo"
                          aria-hidden
                        />
                        {hero.status === 'verificado'
                          ? 'Liberado'
                          : 'Retenido hasta tu OK'}
                      </td>
                    </tr>
                  </tbody>
                </table>
                {!ready ? (
                  <p className="entrega-note">
                    {hero.status !== 'resguardo'
                      ? 'Aún no hay anticipo/entrega lista. Completa el flujo Fundación primero.'
                      : 'Faltan foto y factura de entrega para poder confirmar.'}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                disabled={!ready || busy}
                onClick={() => void confirmLiberar()}
              >
                {busy
                  ? networkLive
                    ? 'Liberando remanente en la red…'
                    : 'Confirmando…'
                  : 'Confirmar y liberar 60%'}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={goRetenerForm}
              >
                Marcar inconsistencia
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--veedor-ops">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Checklist del veedor</h2>
                <p>
                  <span className="carto__badge carto__badge--inline">
                    Galapa · Coliseo Municipal
                  </span>
                </p>
              </div>
              <div className="dossier__body">
                <p className="veedor-banner" role="status">
                  Solo el veedor puede liberar el 60%. Sin tu OK el remanente
                  sigue en caja segura.
                </p>
                <ul className="checklist checklist--cover checklist--verify">
                  <li>Foto sin rostros de niños (Ley 1581)</li>
                  <li>Factura legible</li>
                  <li>Cantidad / lugar coherentes con la campaña</li>
                  <li>Monto alineado a cotización / meta</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {outcome === 'liberar' ? (
        <section className="step-panel scene scene--veedor-liberar">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Liberar</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Confirmaste la entrega. Se liberó el 60% restante. Los vecinos
              pueden verlo en la bitácora pública.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Entrega verificada</h2>
                <p>Remanente liberado tras acta territorial.</p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Decisión</th>
                      <td>
                        <span
                          className="status-dot status-dot--ok"
                          aria-hidden
                        />
                        Confirmada
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Liberación</th>
                      <td>✓ 60% · {formatCop(remanente60)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Estado campaña</th>
                      <td>Verificado</td>
                    </tr>
                    <tr>
                      <th scope="row">Bitácora</th>
                      <td>Visible para vecinos</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => onSelectRole('ciudadano')}
              >
                Ver bitácora pública
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => onSelectRole('fundacion')}
              >
                Volver a Fundación
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--veedor-ops">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Cierre de caja</h2>
              </div>
              <div className="dossier__body">
                <p className="anticipo-banner" role="status">
                  Caja completa: anticipo 40% + remanente 60% ya salieron.
                </p>
                <ol className="lib-path">
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      ✓
                    </span>
                    <div className="lib-path__copy">
                      <strong>Anticipo 40%</strong>
                      <span>{formatCop(anticipo40)}</span>
                    </div>
                  </li>
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      ✓
                    </span>
                    <div className="lib-path__copy">
                      <strong>60% liberado</strong>
                      <span>{formatCop(remanente60)}</span>
                    </div>
                  </li>
                </ol>
                <div style={{ marginTop: 16 }}>
                  {lastProof ? <ProofCard proof={lastProof} /> : null}
                  <CajaSeguraLedger
                    events={ledger.filter(
                      (e) =>
                        e.campaignId === hero.id &&
                        (e.kind === 'liberacion_40' ||
                          e.kind === 'liberacion_60'),
                    )}
                    title="Comprobantes de liberación"
                    emptyHint="Al confirmar el acta aparecerá Comprobar movimiento."
                    limit={4}
                    showTechnical={false}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {outcome === 'retener' ? (
        <section className="step-panel scene scene--veedor-retener">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Retener</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Marca qué no cuadra. El 60% no sale de la caja segura hasta que
              se corrija.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Inconsistencia</h2>
                <p>Describe el motivo con claridad para la fundación.</p>
              </div>
              <div className="dossier__body">
                <label className="veedor-motivo-label" htmlFor="motivo">
                  Motivo
                </label>
                <textarea
                  id="motivo"
                  className="textarea"
                  rows={4}
                  placeholder="Ej. la factura no coincide con la cantidad entregada…"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                />
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Efecto</th>
                      <td>60% retenido en caja segura</td>
                    </tr>
                    <tr>
                      <th scope="row">Siguiente</th>
                      <td>Fundación corrige evidencia</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                disabled={!motivo.trim()}
                onClick={confirmRetener}
              >
                Retener liberación
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setOutcome('acta')}
              >
                Volver al acta
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--veedor-ops">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Poder de decir no</h2>
              </div>
              <div className="dossier__body">
                <p className="veedor-banner" role="status">
                  {retained
                    ? 'Retención registrada. El 60% no sale.'
                    : 'Sin motivo no se registra la retención.'}
                </p>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => onSelectRole('fundacion')}
                >
                  Ir a Fundación
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </ActorShell>
  )
}
