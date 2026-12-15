import type { LedgerEvent } from '../../shared/types/ledger'
import { LEDGER_KIND_LABEL } from '../../shared/types/ledger'
import { formatCop } from '../role-actions'
import './ledger.css'

export interface CajaSeguraLedgerProps {
  events: LedgerEvent[]
  title?: string
  emptyHint?: string
  /** Máximo de filas visibles (más recientes primero). */
  limit?: number
  showTechnical?: boolean
}

function kindClass(kind: LedgerEvent['kind']): string {
  switch (kind) {
    case 'aporte':
      return 'farol-ledger__dot--aporte'
    case 'liberacion_40':
      return 'farol-ledger__dot--e1'
    case 'evidencia':
      return 'farol-ledger__dot--ev'
    case 'liberacion_60':
      return 'farol-ledger__dot--e2'
    case 'inconsistencia':
      return 'farol-ledger__dot--bad'
    default:
      return ''
  }
}

export function CajaSeguraLedger({
  events,
  title = 'Bitácora de la caja segura',
  emptyHint = 'Aún no hay movimientos. Cuando aportes o se libere una etapa, aparecerán aquí.',
  limit = 8,
  showTechnical = true,
}: CajaSeguraLedgerProps) {
  const sorted = [...events].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
  )
  const visible = sorted.slice(0, limit)

  return (
    <section className="farol-ledger" aria-label={title}>
      <header className="farol-ledger__head">
        <h3 className="farol-ledger__title">{title}</h3>
        <p className="farol-ledger__sub">
          Cada paso deja un comprobante. Así se audita sin jerga.
        </p>
      </header>

      {visible.length === 0 ? (
        <p className="farol-ledger__empty">{emptyHint}</p>
      ) : (
        <ol className="farol-ledger__list">
          {visible.map((ev) => {
            const checkUrl = ev.publicUrl ?? ev.explorerUrl
            return (
              <li key={ev.id} className="farol-ledger__item">
                <span
                  className={`farol-ledger__dot ${kindClass(ev.kind)}`}
                  aria-hidden
                />
                <div className="farol-ledger__body">
                  <div className="farol-ledger__row">
                    <span className="farol-ledger__kind">
                      {LEDGER_KIND_LABEL[ev.kind]}
                    </span>
                    {ev.amountCop != null ? (
                      <span className="farol-ledger__amount">
                        {formatCop(ev.amountCop)}
                      </span>
                    ) : null}
                  </div>
                  <p className="farol-ledger__label">{ev.label}</p>
                  <p className="farol-ledger__ref">
                    Ref. {ev.receiptRef}
                    {ev.mode === 'fallback' ? ' · simulación estable' : ' · red'}
                  </p>
                  {showTechnical && ev.txHash ? (
                    <p className="farol-ledger__tech">
                      Movimiento {ev.txHash.slice(0, 18)}…
                    </p>
                  ) : null}
                  <div className="farol-ledger__actions">
                    {ev.publicUrl ? (
                      <a
                        className="farol-ledger__link"
                        href={ev.publicUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Comprobar recibo público ↗
                      </a>
                    ) : null}
                    {ev.explorerUrl ? (
                      <a
                        className="farol-ledger__link farol-ledger__link--tech"
                        href={ev.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={
                          ev.mode === 'fallback'
                            ? 'En simulación el enlace puede no existir aún en la red'
                            : 'Abrir en explorador Stellar Testnet'
                        }
                      >
                        {ev.mode === 'fallback'
                          ? 'Huella de caja (simulación) ↗'
                          : 'Ver en explorador Stellar ↗'}
                      </a>
                    ) : checkUrl && !ev.publicUrl ? (
                      <a
                        className="farol-ledger__link"
                        href={checkUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Comprobar movimiento ↗
                      </a>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
