import { useMemo, useState } from 'react'
import type { Campaign, Role } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import {
  attachDeliveryEvidence,
  attachQuote,
  cloneCampaign,
  formatCop,
} from '../role-actions'
import { AtlanticoMap } from '../map'
import { CajaSeguraLedger } from '../ledger'
import { ActorShell, type ActorStep } from './ActorShell'
import { ProofCard } from './ProofCard'
import type { LastProof } from './proof'

export interface FundacionWorldProps {
  campaigns: Campaign[]
  ledger: LedgerEvent[]
  focusCampaignId?: string
  missionHint?: string
  lastProof?: LastProof | null
  networkLabel?: string
  networkLive?: boolean
  onUpdateCampaign: (campaign: Campaign) => void
  onChangeActor: () => void
  onSelectRole: (role: Role) => void
  onAfterStageChange?: (prev: Campaign, next: Campaign) => void | Promise<void>
}

type CotizaState =
  | 'sin_archivo'
  | 'archivo_listo'
  | 'en_revision'
  | 'aprobada'

const STEPS: ActorStep[] = [
  {
    id: 1,
    label: 'Espera',
    tag: 'Espera',
    mission: 'Meta aún abierta: no hay anticipo.',
  },
  {
    id: 2,
    label: 'Meta',
    tag: 'Meta',
    mission: 'Meta completa: pide cotización.',
  },
  {
    id: 3,
    label: 'Cotiza',
    tag: 'Cotiza',
    mission: 'Adjunta cotización del proveedor.',
  },
  {
    id: 4,
    label: 'Anticipo',
    tag: '40%',
    mission: 'Anticipo 40% liberado.',
  },
  {
    id: 5,
    label: 'Entrega',
    tag: 'Entrega',
    mission: 'Sube foto (sin rostros) + factura.',
  },
  {
    id: 6,
    label: 'Handoff',
    tag: 'Handoff',
    mission: 'Espera la revisión del veedor.',
  },
]

function goalReached(c: Campaign): boolean {
  return c.raisedCop >= c.goalCop || c.itemCurrent >= c.itemTarget
}

function defaultStep(c: Campaign): number {
  if (c.status === 'verificado') return 6
  if (c.status === 'resguardo') {
    const m2 = c.milestones[1]
    const hasBundle =
      !!m2 &&
      m2.evidence.some((e) => e.kind === 'foto') &&
      m2.evidence.some((e) => e.kind === 'factura')
    return hasBundle ? 6 : 4
  }
  return goalReached(c) ? 2 : 1
}

export function FundacionWorld({
  campaigns,
  ledger,
  lastProof,
  networkLabel,
  networkLive,
  focusCampaignId,
  onUpdateCampaign,
  onSelectRole,
  onAfterStageChange,
}: FundacionWorldProps) {
  const selected = useMemo(() => {
    const id = focusCampaignId ?? campaigns[0]?.id
    return campaigns.find((c) => c.id === id) ?? campaigns[0] ?? null
  }, [campaigns, focusCampaignId])

  const [step, setStep] = useState(() =>
    selected ? defaultStep(selected) : 1,
  )
  const [cotiza, setCotiza] = useState<CotizaState>('sin_archivo')
  const [cotizaName, setCotizaName] = useState('')
  const [cotizaPreview, setCotizaPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [fotoName, setFotoName] = useState('')
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [facturaName, setFacturaName] = useState('')
  const [facturaPreview, setFacturaPreview] = useState<string | null>(null)
  const [facturaIsPdf, setFacturaIsPdf] = useState(false)

  if (!selected) return null

  const avance40 = Math.round(selected.goalCop * 0.4)
  const remanente60 = Math.round(selected.goalCop * 0.6)
  const metaOk = goalReached(selected)
  const released40 = selected.status === 'resguardo' || selected.status === 'verificado'
  const evidenceSent =
    selected.status === 'resguardo' &&
    !!selected.milestones[1]?.evidence.some((e) => e.kind === 'foto') &&
    !!selected.milestones[1]?.evidence.some((e) => e.kind === 'factura')

  function onPickCotiza(file: File | null) {
    if (!file) return
    setCotizaName(file.name)
    setCotiza('archivo_listo')
    if (file.type.startsWith('image/')) {
      setCotizaPreview(URL.createObjectURL(file))
    } else {
      setCotizaPreview(null)
    }
  }

  async function runCotizaPrimary() {
    if (cotiza === 'archivo_listo') {
      setCotiza('en_revision')
      return
    }
    if (cotiza === 'aprobada' && !released40) {
      setBusy(true)
      try {
        const prev = cloneCampaign(selected)
        const base = cloneCampaign(selected)
        if (!goalReached(base)) {
          base.raisedCop = base.goalCop
          base.itemCurrent = base.itemTarget
        }
        const next = attachQuote(
          base,
          cotizaPreview ?? `mock://cotizacion/${cotizaName || 'archivo'}`,
          cotizaName || 'Cotización del proveedor',
        )
        onUpdateCampaign(next)
        await onAfterStageChange?.(prev, next)
        setStep(4)
      } finally {
        setBusy(false)
      }
    }
  }

  async function completeMetaDemo() {
    const prev = cloneCampaign(selected)
    const next = cloneCampaign(selected)
    next.raisedCop = next.goalCop
    next.itemCurrent = next.itemTarget
    onUpdateCampaign(next)
    await onAfterStageChange?.(prev, next)
    setStep(2)
  }

  async function sendToVeedor() {
    if (!fotoName || !facturaName || busy) return
    setBusy(true)
    try {
      const prev = cloneCampaign(selected)
      let next = attachDeliveryEvidence(
        selected,
        'foto',
        fotoPreview ?? `mock://foto/${fotoName}`,
        'Foto de entrega',
      )
      next = attachDeliveryEvidence(
        next,
        'factura',
        facturaPreview ?? `mock://factura/${facturaName}`,
        'Factura',
      )
      onUpdateCampaign(next)
      await onAfterStageChange?.(prev, next)
      setStep(6)
    } finally {
      setBusy(false)
    }
  }

  const primaryCotizaLabel = busy
    ? networkLive
      ? 'Liberando anticipo en la red…'
      : 'Procesando…'
    : cotiza === 'sin_archivo'
      ? 'Adjunta la cotización'
      : cotiza === 'archivo_listo'
        ? 'Enviar a revisión'
        : cotiza === 'en_revision'
          ? 'En revisión…'
          : 'Pedir liberación 40%'

  const cotizaDisabled =
    busy ||
    cotiza === 'sin_archivo' ||
    cotiza === 'en_revision' ||
    (cotiza === 'aprobada' && released40)

  return (
    <ActorShell
      role="fundacion"
      roleLabel="fundación"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onSelectRole={onSelectRole}
      networkLabel={networkLabel}
      networkLive={networkLive}
    >
      {step === 1 ? (
        <section className="step-panel scene scene--map scene--espera">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Espera</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Todavía no puedes operar con la caja. Galapa sigue recaudando.
            </p>
            <div className="dossier dossier--gate">
              <div className="dossier__head">
                <h2>Campaña en curso</h2>
              </div>
              <div className="dossier__body">
                <table className="dossier__table dossier__table--gate">
                  <tbody>
                    <tr>
                      <th scope="row">Campaña</th>
                      <td>
                        {selected.itemTarget} {selected.itemLabel} ·{' '}
                        {selected.municipality}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Avance</th>
                      <td>
                        {selected.itemCurrent} de {selected.itemTarget} ·{' '}
                        {formatCop(selected.raisedCop)}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Anticipo</th>
                      <td>
                        {metaOk
                          ? 'Meta lista · pasa a Cotiza'
                          : 'Bloqueado hasta completar la meta'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Reparto</th>
                      <td>Coliseo Municipal · Villa Olímpica</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              {metaOk ? (
                <button
                  type="button"
                  className="btn btn--cayena btn--gate"
                  onClick={() => setStep(2)}
                >
                  Ir a Meta
                  <span className="arrow" aria-hidden>
                    →
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--cayena btn--gate"
                  onClick={() => void completeMetaDemo()}
                >
                  Completar meta (demo)
                  <span className="arrow" aria-hidden>
                    →
                  </span>
                </button>
              )}
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="carto carto--leaflet is-street">
              <div className="carto__leaflet" style={{ minHeight: 320 }}>
                <AtlanticoMap
                  campaigns={campaigns}
                  selectedCampaignId={selected.id}
                  layout="atlas"
                  className="h-full min-h-[320px]"
                />
              </div>
              <div className="carto__spine" aria-hidden>
                ESPERA · GALAPA EN RECAUDO
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="step-panel scene scene--meta">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Meta</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              La meta de Galapa está completa. Sube la cotización para liberar
              el 40%.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Estado operativo</h2>
                <p>Galapa · novena · caja segura</p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Meta</th>
                      <td>
                        ✓ {formatCop(selected.goalCop)} reunidos (
                        {selected.itemTarget}/{selected.itemTarget} juguetes)
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Cotización</th>
                      <td>
                        {cotiza === 'aprobada' || released40
                          ? '✓ Lista'
                          : '○ Pendiente'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Anticipo 40%</th>
                      <td>
                        {released40 ? '✓ Liberado' : '○ Bloqueado'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(3)}
              >
                Adjuntar cotización
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--meta-ops">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Checklist operativo</h2>
                <p>Lo que ya está y lo que falta para liberar el anticipo.</p>
              </div>
              <div className="dossier__body">
                <ul className="checklist checklist--ops">
                  <li className="is-done">
                    <span className="checklist__mark" aria-hidden>
                      ✓
                    </span>
                    <span>Meta reunida</span>
                  </li>
                  <li>
                    <span className="checklist__mark" aria-hidden>
                      ○
                    </span>
                    <span>Cotización del proveedor</span>
                  </li>
                  <li>
                    <span className="checklist__mark" aria-hidden>
                      ○
                    </span>
                    <span>Liberación del 40%</span>
                  </li>
                </ul>
                <p className="ficha-section-label">La cotización debe cubrir</p>
                <ul className="checklist checklist--cover">
                  <li>60 juguetes</li>
                  <li>Entrega en Galapa / Coliseo Municipal</li>
                  <li>Monto alineado a la campaña</li>
                </ul>
                <p className="meta-ops-note">
                  Con la cotización, la caja puede liberar el 40% de anticipo
                  sin que adelantes de tu bolsillo.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="step-panel scene scene--cotiza">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Cotiza</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Adjunta la cotización del proveedor. Debe cubrir 60 juguetes y la
              entrega en Galapa.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Adjuntar cotización</h2>
                <p>
                  PDF o foto legible. La cotización se revisa antes de liberar
                  el anticipo.
                </p>
              </div>
              <div className="dossier__body">
                <label className="upload upload--file">
                  <span>
                    {cotizaName ? cotizaName : 'Elegir PDF o foto'}
                  </span>
                  <input
                    className="upload__input"
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    onChange={(e) =>
                      onPickCotiza(e.target.files?.[0] ?? null)
                    }
                  />
                </label>
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Meta</th>
                      <td>✓ Completa</td>
                    </tr>
                    <tr>
                      <th scope="row">Archivo</th>
                      <td>
                        {cotiza === 'sin_archivo'
                          ? '○ Pendiente'
                          : '✓ Listo'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Revisión</th>
                      <td>
                        {cotiza === 'aprobada'
                          ? '✓ Aprobada'
                          : cotiza === 'en_revision'
                            ? '● En revisión'
                            : '○ Pendiente'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Anticipo 40%</th>
                      <td>
                        {released40
                          ? '✓ Liberado'
                          : '○ Bloqueado hasta revisión aprobada'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                disabled={cotizaDisabled}
                aria-disabled={cotizaDisabled}
                onClick={() => void runCotizaPrimary()}
              >
                {primaryCotizaLabel}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--cotiza-preview">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Vista previa</h2>
                <p>Revisa el adjunto antes de enviarlo a revisión.</p>
              </div>
              <div className="dossier__body">
                <p className="cotiza-banner" role="status">
                  Subir un archivo no libera plata. Primero revisión, después
                  el anticipo.
                </p>
                <div className="cotiza-preview">
                  {!cotizaName ? (
                    <p className="cotiza-preview__empty">
                      Aún no hay archivo. Sube un PDF o una foto legible.
                    </p>
                  ) : cotizaPreview ? (
                    <img
                      className="cotiza-preview__img"
                      src={cotizaPreview}
                      alt="Vista previa de la cotización"
                    />
                  ) : (
                    <div className="cotiza-preview__pdf">
                      <p className="cotiza-preview__pdf-name">{cotizaName}</p>
                      <p className="cotiza-preview__pdf-meta">
                        PDF listo para revisión
                      </p>
                    </div>
                  )}
                </div>
                <p className="ficha-section-label">Cómo se comprueba</p>
                <ul className="checklist checklist--cover checklist--verify">
                  <li>Se revisa cantidad, lugar y monto</li>
                  <li>Se confirma proveedor cuando aplique</li>
                  <li>El anticipo 40% solo se libera con revisión OK</li>
                  <li>El 60% exige entrega + factura + veedor</li>
                </ul>
                {cotiza === 'en_revision' ? (
                  <button
                    type="button"
                    className="btn btn--ghost cotiza-approve-demo"
                    onClick={() => setCotiza('aprobada')}
                  >
                    Aprobar cotización (demo)
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 4 ? (
        <section className="step-panel scene scene--anticipo">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Anticipo</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Ya puedes separar el pedido. El 60% se libera con evidencia de
              entrega y veedor.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Estado de la caja</h2>
                <p>
                  Galapa · meta {formatCop(selected.goalCop)} · novena
                </p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Liberado</th>
                      <td>✓ {formatCop(avance40)} (40%)</td>
                    </tr>
                    <tr>
                      <th scope="row">En caja segura</th>
                      <td>
                        <span
                          className="status-dot status-dot--resguardo"
                          aria-hidden
                        />
                        {formatCop(remanente60)} (60%)
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Base</th>
                      <td>Cotización aprobada</td>
                    </tr>
                    <tr>
                      <th scope="row">Pendiente</th>
                      <td>Foto + factura + OK veedor</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(5)}
              >
                Registrar entrega
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--anticipo-proof">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Comprobante del anticipo</h2>
              </div>
              <div className="dossier__body">
                <p className="anticipo-banner" role="status">
                  El anticipo ya salió de la caja. Lo que falta se libera al
                  comprobar la entrega.
                </p>
                <ol className="lib-path">
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      ✓
                    </span>
                    <div className="lib-path__copy">
                      <strong>Meta</strong>
                      <span>Reunida</span>
                    </div>
                  </li>
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      ✓
                    </span>
                    <div className="lib-path__copy">
                      <strong>Anticipo 40%</strong>
                      <span>{formatCop(avance40)}</span>
                    </div>
                  </li>
                  <li className="lib-path__step is-next">
                    <span className="lib-path__mark" aria-hidden>
                      4
                    </span>
                    <div className="lib-path__copy">
                      <strong>Entrega</strong>
                      <span>Siguiente</span>
                    </div>
                  </li>
                </ol>
                <div style={{ marginTop: 16 }}>
                  {lastProof ? <ProofCard proof={lastProof} /> : null}
                  <CajaSeguraLedger
                    events={ledger.filter(
                      (e) =>
                        e.campaignId === selected.id &&
                        (e.kind === 'liberacion_40' || e.kind === 'aporte'),
                    )}
                    title="Comprobantes del anticipo"
                    emptyHint="Al liberar el 40% aparecerá aquí el enlace Comprobar."
                    limit={4}
                    showTechnical={false}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 5 ? (
        <section className="step-panel scene scene--entrega">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Entrega</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Sube la foto de la entrega (sin rostros) y la factura. El veedor
              las revisa antes de liberar el 60%.
            </p>
            <p className="entrega-ley" role="note">
              Ley 1581: no subas fotos con rostros identificables de niños.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Evidencia de entrega</h2>
                <p>Foto + factura · el 60% no se libera aquí.</p>
              </div>
              <div className="dossier__body">
                <div className="evidence-grid">
                  <label className="upload upload--file">
                    <span>{fotoName || 'Foto de entrega'}</span>
                    <input
                      className="upload__input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        setFotoName(f.name)
                        setFotoPreview(URL.createObjectURL(f))
                      }}
                    />
                  </label>
                  <label className="upload upload--file">
                    <span>{facturaName || 'Factura'}</span>
                    <input
                      className="upload__input"
                      type="file"
                      accept="image/*,.pdf,application/pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        setFacturaName(f.name)
                        setFacturaIsPdf(!f.type.startsWith('image/'))
                        setFacturaPreview(
                          f.type.startsWith('image/')
                            ? URL.createObjectURL(f)
                            : null,
                        )
                      }}
                    />
                  </label>
                </div>
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Destino</th>
                      <td>
                        Veedor · {selected.veedorName ?? 'territorio'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Remanente</th>
                      <td>
                        <span
                          className="status-dot status-dot--resguardo"
                          aria-hidden
                        />
                        60% retenido hasta acta ({formatCop(remanente60)})
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Foto</th>
                      <td>{fotoName ? '✓ Lista' : '○ Pendiente'}</td>
                    </tr>
                    <tr>
                      <th scope="row">Factura</th>
                      <td>{facturaName ? '✓ Lista' : '○ Pendiente'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                disabled={!fotoName || !facturaName || busy}
                onClick={() => void sendToVeedor()}
              >
                Enviar a veedor
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--entrega-preview">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Vista previa</h2>
              </div>
              <div className="dossier__body">
                <p className="entrega-banner" role="status">
                  Enviar no libera el 60%. El veedor confirma y recién ahí se
                  suelta el remanente.
                </p>
                <p className="ficha-section-label">Foto</p>
                <div className="cotiza-preview">
                  {fotoPreview ? (
                    <img
                      className="cotiza-preview__img"
                      src={fotoPreview}
                      alt="Foto de entrega"
                    />
                  ) : (
                    <p className="cotiza-preview__empty">Aún no hay foto.</p>
                  )}
                </div>
                <p className="ficha-section-label">Factura</p>
                <div className="cotiza-preview">
                  {facturaPreview ? (
                    <img
                      className="cotiza-preview__img"
                      src={facturaPreview}
                      alt="Factura"
                    />
                  ) : facturaIsPdf && facturaName ? (
                    <div className="cotiza-preview__pdf">
                      <p className="cotiza-preview__pdf-name">{facturaName}</p>
                    </div>
                  ) : (
                    <p className="cotiza-preview__empty">Aún no hay factura.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 6 ? (
        <section className="step-panel scene scene--handoff">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Handoff</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Evidencia enviada al veedor. El 60% se libera solo con su
              revisión. Tú no puedes liberarlo sola.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>En manos del veedor</h2>
                <p>Espera territorial · Galapa</p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Evidencia</th>
                      <td>
                        {evidenceSent || selected.status === 'verificado'
                          ? '✓ Enviada al veedor'
                          : '○ Pendiente'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Estado</th>
                      <td>
                        <span
                          className="status-dot status-dot--resguardo"
                          aria-hidden
                        />
                        {selected.status === 'verificado'
                          ? 'Verificado'
                          : 'En revisión'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Actor</th>
                      <td>
                        Veedor · {selected.veedorName ?? 'territorio'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Remanente</th>
                      <td>
                        {selected.status === 'verificado'
                          ? '60% liberado'
                          : `60% retenido (${formatCop(remanente60)})`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => onSelectRole('veedor')}
              >
                Ir a veedor
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => onSelectRole('ciudadano')}
              >
                Volver a público
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--handoff-ops">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Resumen enviado</h2>
              </div>
              <div className="dossier__body">
                <p className="handoff-banner" role="status">
                  Sin OK del veedor no se suelta el remanente.
                </p>
                <ul className="checklist checklist--cover">
                  <li>Foto de entrega</li>
                  <li>Factura</li>
                  <li>Alineación con cotización / campaña</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </ActorShell>
  )
}
