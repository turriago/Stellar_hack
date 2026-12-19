import { useMemo, useState } from 'react'
import type { Campaign, Role } from '../../shared/types/campaign'
import type { LedgerEvent } from '../../shared/types/ledger'
import { AtlanticoMap } from '../map'
import type { DonationPayload } from '../donate-flow'
import { CajaSeguraLedger } from '../ledger'
import { ActorShell, type ActorStep } from './ActorShell'
import { ProofCard } from './ProofCard'
import type { LastProof } from './proof'
import { statusLabel } from '../role-actions'

export interface CiudadanoWorldProps {
  campaigns: Campaign[]
  selectedId: string
  ledger: LedgerEvent[]
  missionHint?: string
  lastProof?: LastProof | null
  networkLabel?: string
  networkLive?: boolean
  onSelectCampaign: (campaign: Campaign) => void
  onConfirmDonation: (payload: DonationPayload) => void | Promise<void>
  onChangeActor: () => void
  onSelectRole: (role: Role) => void
}

const UNIT = 30_000
const STEPS: ActorStep[] = [
  {
    id: 1,
    label: 'Inicio',
    tag: 'Inicio',
    mission: 'Tu aporte queda en caja segura hasta la entrega en el sector.',
  },
  { id: 2, label: 'Mapa', tag: 'Mapa', mission: 'Localiza Galapa en el mapa.' },
  {
    id: 3,
    label: 'Ficha',
    tag: 'Ficha',
    mission: 'Revisa meta, etapas y unidades.',
  },
  {
    id: 4,
    label: 'Aporte',
    tag: 'Aporte',
    mission: 'Elige 1 o 2 juguetes y confirma.',
  },
  {
    id: 5,
    label: 'Recibo',
    tag: 'Recibo',
    mission: 'Tu aporte quedó en la bitácora.',
  },
  {
    id: 6,
    label: 'Comunidad',
    tag: 'Comunidad',
    mission: 'Invita a alguien de Galapa a sumar un juguete.',
  },
]

function money(n: number): string {
  return `$${n.toLocaleString('es-CO')}`
}

export function CiudadanoWorld({
  campaigns,
  selectedId,
  ledger,
  lastProof,
  networkLabel,
  networkLive,
  onSelectCampaign,
  onConfirmDonation,
  onSelectRole,
}: CiudadanoWorldProps) {
  const [step, setStep] = useState(1)
  const [mode, setMode] = useState<'plata' | 'fisico'>('plata')
  const [toys, setToys] = useState(2)
  const [customAmount, setCustomAmount] = useState('')
  const [tipOn, setTipOn] = useState(false)
  const [tipAmount, setTipAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<{
    items: number
    amount: number
    tip: number
    mode: 'plata' | 'fisico'
  } | null>(null)

  const selected =
    campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null

  const pct = selected
    ? Math.min(
        100,
        Math.round((selected.raisedCop / Math.max(1, selected.goalCop)) * 100),
      )
    : 0

  const parsedCustom = Number(String(customAmount).replace(/\D/g, '')) || 0
  const tipCop = tipOn
    ? Number(String(tipAmount).replace(/\D/g, '')) || 0
    : 0

  const amountCop =
    mode === 'fisico'
      ? 0
      : parsedCustom >= 2000
        ? parsedCustom
        : toys * UNIT

  const itemsCount =
    mode === 'fisico'
      ? toys
      : parsedCustom >= 2000
        ? Math.max(1, Math.round(parsedCustom / UNIT))
        : toys

  const campaignLedger = useMemo(
    () => (selected ? ledger.filter((e) => e.campaignId === selected.id) : []),
    [ledger, selected],
  )

  async function confirmAporte() {
    if (!selected || busy) return
    setBusy(true)
    try {
      await onConfirmDonation({
        campaignId: selected.id,
        amountCop,
        tipCop,
        itemsCount,
      })
      setLastReceipt({
        items: itemsCount,
        amount: amountCop,
        tip: tipCop,
        mode,
      })
      setStep(5)
    } finally {
      setBusy(false)
    }
  }

  if (!selected) return null

  return (
    <ActorShell
      role="ciudadano"
      roleLabel="público"
      steps={STEPS}
      activeStep={step}
      onStepChange={setStep}
      onSelectRole={onSelectRole}
      networkLabel={networkLabel}
      networkLive={networkLive}
    >
      {step === 1 ? (
        <section className="step-panel scene scene--map scene--gate">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Juguetes para la novena de Galapa</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Tu aporte queda en caja segura hasta la entrega en el sector.
            </p>
            <div className="dossier dossier--gate">
              <div className="dossier__head dossier__head--with-stamp">
                <h2>Meta anclada</h2>
                <div className="stamp stamp--inline" aria-hidden>
                  <span>Compromiso cívico</span>
                </div>
              </div>
              <div className="dossier__body">
                <table className="dossier__table dossier__table--gate">
                  <tbody>
                    <tr>
                      <th scope="row">Objetivo</th>
                      <td>
                        {selected.itemTarget} {selected.itemLabel}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Fundación</th>
                      <td>Fundación Luz de Barrio</td>
                    </tr>
                    <tr>
                      <th scope="row">Ubicación</th>
                      <td>
                        {selected.municipality} · {selected.neighborhood}{' '}
                        (Atlántico)
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="meta-meter" role="group" aria-label="Avance">
                  <div className="meta-meter__head">
                    <span className="meta-meter__label">Avance de la meta</span>
                    <span className="meta-meter__state">
                      <span
                        className="status-dot status-dot--recauda"
                        aria-hidden
                      />
                      {statusLabel(selected.status)}
                    </span>
                  </div>
                  <div
                    className="meta-meter__track"
                    role="progressbar"
                    aria-valuenow={selected.itemCurrent}
                    aria-valuemin={0}
                    aria-valuemax={selected.itemTarget}
                  >
                    <span
                      className="meta-meter__fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="meta-meter__foot">
                    <span>
                      <strong>{selected.itemCurrent}</strong> de{' '}
                      <strong>{selected.itemTarget}</strong> {selected.itemLabel}
                    </span>
                    <span className="meta-meter__pct">{pct}%</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(2)}
              >
                Mira donde estamos actuando
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="carto carto--photo">
              <img
                className="carto__photo"
                src="/assets/gate-novena.jpg"
                alt="Vecino entrega un juguete a un niño en el barrio durante la novena"
              />
              <div className="carto__badge">
                Galapa · Villa Olímpica · Novena
              </div>
              <div className="carto__spine" aria-hidden>
                COMPROMISO CÍVICO // ENTREGA EN EL SECTOR
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="step-panel scene scene--map">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Mapa</h1>
            </div>
            <aside className="map-place is-delivery">
              <div className="map-place__dossier">
                <div className="dossier__head">
                  <h2>Coliseo Municipal de Galapa</h2>
                  <p>
                    Aquí se repartirán los juguetes de la novena cuando se
                    cumpla la meta.
                  </p>
                </div>
                <div className="dossier__body">
                  <table className="dossier__table">
                    <tbody>
                      <tr>
                        <th scope="row">Barrio</th>
                        <td>{selected.neighborhood}</td>
                      </tr>
                      <tr>
                        <th scope="row">Avance</th>
                        <td>
                          <span
                            className="status-dot status-dot--recauda"
                            aria-hidden
                          />
                          {selected.itemCurrent}/{selected.itemTarget}{' '}
                          {selected.itemLabel}
                        </td>
                      </tr>
                      <tr>
                        <th scope="row">Estado</th>
                        <td>{statusLabel(selected.status)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </aside>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(3)}
              >
                Abrir ficha Galapa
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="carto carto--leaflet is-street">
              <div className="carto__leaflet" style={{ minHeight: 320 }}>
                <AtlanticoMap
                  campaigns={campaigns}
                  selectedCampaignId={selected.id}
                  onSelectCampaign={onSelectCampaign}
                  layout="atlas"
                  className="h-full min-h-[320px]"
                />
              </div>
              <div className="carto__spine" aria-hidden>
                CARTOGRAFÍA SOCIAL // ATLÁNTICO
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="step-panel scene scene--ficha">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Ficha</h1>
            </div>
            <p className="scene__lead">
              Así se junta y se libera el dinero de la novena en Galapa.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Ficha de campaña</h2>
                <p>
                  {selected.itemTarget} {selected.itemLabel} · el dinero viaja
                  en dos tramos.
                </p>
              </div>
              <div className="dossier__body">
                <div className="ficha-facts" aria-label="Datos de la campaña">
                  <div className="ficha-facts__item">
                    <span className="ficha-facts__k">Meta</span>
                    <strong className="ficha-facts__v">
                      {selected.itemTarget}
                    </strong>
                    <span className="ficha-facts__u">{selected.itemLabel}</span>
                  </div>
                  <div className="ficha-facts__item">
                    <span className="ficha-facts__k">Unidad</span>
                    <strong className="ficha-facts__v">$30k</strong>
                    <span className="ficha-facts__u">por juguete</span>
                  </div>
                  <div className="ficha-facts__item">
                    <span className="ficha-facts__k">Total</span>
                    <strong className="ficha-facts__v">
                      {money(selected.goalCop)}
                    </strong>
                    <span className="ficha-facts__u">a recaudar</span>
                  </div>
                </div>
                <p className="ficha-section-label">Caja segura por etapas</p>
                <ol className="lib-path">
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      1
                    </span>
                    <div className="lib-path__copy">
                      <strong>Aportes</strong>
                      <span>Entran a la caja segura</span>
                    </div>
                  </li>
                  <li className="lib-path__step">
                    <span className="lib-path__mark" aria-hidden>
                      2
                    </span>
                    <div className="lib-path__copy">
                      <strong>40% anticipo</strong>
                      <span>Con cotización aprobada</span>
                    </div>
                  </li>
                  <li className="lib-path__step">
                    <span className="lib-path__mark" aria-hidden>
                      3
                    </span>
                    <div className="lib-path__copy">
                      <strong>60% final</strong>
                      <span>Con foto, factura y veedor</span>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(4)}
              >
                Quiero aportar
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Avance vivo</h2>
                <p>
                  {selected.municipality} · {selected.neighborhood}
                </p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Recaudado</th>
                      <td>{money(selected.raisedCop)} COP</td>
                    </tr>
                    <tr>
                      <th scope="row">Unidades</th>
                      <td>
                        {selected.itemCurrent}/{selected.itemTarget}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Estado</th>
                      <td>{statusLabel(selected.status)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 4 ? (
        <section className="step-panel scene scene--aporte">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Aporte</h1>
            </div>
            <p className="scene__lead">
              {mode === 'plata'
                ? 'Elige tus juguetes y confirma. El dinero entra a la caja segura en dos toques.'
                : '¿Ya tienes el juguete? Regístralo y llévalo al punto de entrega. Sin pago.'}
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Elige tu aporte</h2>
                <p>
                  Puedes aportar con plata o llevar el juguete al punto de
                  entrega.
                </p>
              </div>
              <div className="dossier__body">
                <div
                  className="aporte-mode"
                  role="tablist"
                  aria-label="Tipo de aporte"
                >
                  <button
                    type="button"
                    className={`aporte-mode__btn${mode === 'plata' ? ' is-on' : ''}`}
                    role="tab"
                    aria-selected={mode === 'plata'}
                    onClick={() => setMode('plata')}
                  >
                    Con plata
                  </button>
                  <button
                    type="button"
                    className={`aporte-mode__btn${mode === 'fisico' ? ' is-on' : ''}`}
                    role="tab"
                    aria-selected={mode === 'fisico'}
                    onClick={() => setMode('fisico')}
                  >
                    Juguete físico
                  </button>
                </div>

                {mode === 'plata' ? (
                  <>
                    <div className="chip-row" role="group">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`chip${toys === n && parsedCustom < 2000 ? ' is-on' : ''}`}
                          onClick={() => {
                            setToys(n)
                            setCustomAmount('')
                          }}
                        >
                          <strong>
                            {n} juguete{n > 1 ? 's' : ''} · {money(n * UNIT)}
                          </strong>
                        </button>
                      ))}
                    </div>
                    <label className="aporte-custom">
                      <span className="aporte-custom__k">Otro monto</span>
                      <span className="aporte-custom__field">
                        <span className="aporte-custom__prefix" aria-hidden>
                          $
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={customAmount}
                          onChange={(e) => setCustomAmount(e.target.value)}
                          placeholder="Ej. 5.000"
                        />
                      </span>
                    </label>
                    <div className="aporte-slot">
                      <p className="aporte-slot__k">Caja segura</p>
                      <p className="aporte-slot__v">
                        {networkLive
                          ? 'Al confirmar, tu aporte entra a la caja en la red de pruebas y queda en la bitácora.'
                          : 'Al confirmar, tu aporte entra a la bitácora de Galapa (demo estable).'}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="chip-row" role="group">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`chip${toys === n ? ' is-on' : ''}`}
                          onClick={() => setToys(n)}
                        >
                          <strong>
                            {n} juguete{n > 1 ? 's' : ''}
                          </strong>
                          <span>Sin pago</span>
                        </button>
                      ))}
                    </div>
                    <div className="aporte-slot aporte-slot--fisico">
                      <p className="aporte-slot__k">Punto de entrega</p>
                      <p className="aporte-slot__v">
                        Coliseo Municipal · Cra. 26 #13-122 · Galapa
                      </p>
                    </div>
                  </>
                )}

                <div className="aporte-tip">
                  <button
                    type="button"
                    className="tip-toggle"
                    aria-pressed={tipOn}
                    onClick={() => setTipOn((v) => !v)}
                  >
                    <span className="tip-toggle__box" aria-hidden />
                    <span className="tip-toggle__label">
                      Incluir propina (opcional)
                    </span>
                  </button>
                  {tipOn ? (
                    <label className="aporte-custom aporte-custom--tip">
                      <span className="aporte-custom__k">Monto de propina</span>
                      <span className="aporte-custom__field">
                        <span className="aporte-custom__prefix" aria-hidden>
                          $
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={tipAmount}
                          onChange={(e) => setTipAmount(e.target.value)}
                          placeholder="Ej. 1.000"
                        />
                      </span>
                    </label>
                  ) : null}
                </div>

                <table className="dossier__table aporte-total-table">
                  <tbody>
                    <tr>
                      <th scope="row">Total</th>
                      <td>
                        {mode === 'fisico'
                          ? `${itemsCount} juguete(s) · sin pago`
                          : `${money(amountCop + tipCop)} · Caja segura`}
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
                disabled={busy || (mode === 'plata' && amountCop < 2000 && toys < 1)}
                onClick={() => void confirmAporte()}
              >
                {busy
                  ? networkLive
                    ? 'Registrando en la caja…'
                    : 'Confirmando…'
                  : 'Confirmar aporte'}
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual scene__col--aporte-info">
            <div className="dossier">
              <div className="dossier__head">
                <h2>Promesa de resguardo</h2>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Etapa 1</th>
                      <td>
                        <strong>Depósito:</strong> tu aporte entra a la caja
                        segura.
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Etapa 2</th>
                      <td>
                        <strong>Meta completa:</strong> se libera el 40% con
                        cotización.
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Etapa 3</th>
                      <td>
                        <strong>El veedor</strong> valida foto y factura; se
                        libera el 60%.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 5 ? (
        <section className="step-panel scene scene--recibo">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Recibo</h1>
            </div>
            <p className="scene__lead">
              Tu aporte quedó registrado en la bitácora pública de Galapa.
            </p>
            <div className="dossier">
              <div className="dossier__head dossier__head--with-stamp">
                <div>
                  <h2>Aporte registrado</h2>
                  <p>
                    {lastReceipt
                      ? lastReceipt.mode === 'fisico'
                        ? `${lastReceipt.items} juguete(s) · sin pago`
                        : `${lastReceipt.items} juguetes · ${money(lastReceipt.amount)}`
                      : 'Consulta la bitácora abajo'}
                  </p>
                </div>
                <div className="stamp stamp--inline" aria-hidden>
                  <span>En caja</span>
                </div>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Campaña</th>
                      <td>{selected.title}</td>
                    </tr>
                    <tr>
                      <th scope="row">Estado</th>
                      <td>{statusLabel(selected.status)}</td>
                    </tr>
                    <tr>
                      <th scope="row">Movimientos</th>
                      <td>{campaignLedger.length} en bitácora</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() => setStep(6)}
              >
                Invitar a alguien
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Bitácora reciente</h2>
              </div>
              <div className="dossier__body">
                {lastProof ? <ProofCard proof={lastProof} /> : null}
                <CajaSeguraLedger
                  events={campaignLedger}
                  title="Movimientos de la caja"
                  emptyHint="Aún no hay movimientos en esta sesión."
                  limit={5}
                  showTechnical={false}
                />
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === 6 ? (
        <section className="step-panel scene scene--barrio">
          <div className="scene__col">
            <div className="scene__title">
              <h1>Comunidad</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              Invita a alguien de Galapa a sumar un juguete a la novena.
            </p>
            <div className="dossier">
              <div className="dossier__head">
                <h2>Comparte el farol</h2>
                <p>La meta se cumple barrio a barrio.</p>
              </div>
              <div className="dossier__body">
                <table className="dossier__table">
                  <tbody>
                    <tr>
                      <th scope="row">Faltan</th>
                      <td>
                        {Math.max(
                          0,
                          selected.itemTarget - selected.itemCurrent,
                        )}{' '}
                        {selected.itemLabel}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Lugar</th>
                      <td>
                        {selected.neighborhood} · {selected.municipality}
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
                onClick={() => onSelectRole('fundacion')}
              >
                Ver rol Fundación
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setStep(1)}
              >
                Volver al inicio
              </button>
            </div>
          </div>
          <div className="scene__col scene__col--visual">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Qué sigue en Farol</h2>
              </div>
              <div className="dossier__body">
                <ol className="lib-path">
                  <li className="lib-path__step is-on">
                    <span className="lib-path__mark" aria-hidden>
                      1
                    </span>
                    <div className="lib-path__copy">
                      <strong>Público aporta</strong>
                      <span>Caja segura</span>
                    </div>
                  </li>
                  <li className="lib-path__step">
                    <span className="lib-path__mark" aria-hidden>
                      2
                    </span>
                    <div className="lib-path__copy">
                      <strong>Fundación</strong>
                      <span>Cotiza y pide el 40%</span>
                    </div>
                  </li>
                  <li className="lib-path__step">
                    <span className="lib-path__mark" aria-hidden>
                      3
                    </span>
                    <div className="lib-path__copy">
                      <strong>Veedor</strong>
                      <span>Libera el 60% en territorio</span>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </ActorShell>
  )
}
