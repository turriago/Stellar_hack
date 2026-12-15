import type { Campaign } from '../../shared/types/campaign'
import { formatCop, statusLabel } from './campaignActions'

interface CiudadanoPanelProps {
  campaign: Campaign
  onDonate?: () => void
  onShareQr?: () => void
}

export function CiudadanoPanel({
  campaign,
  onDonate,
  onShareQr,
}: CiudadanoPanelProps) {
  return (
    <div className="farol-roles__panel">
      <h3>Seguimiento abierto</h3>
      <p>
        Cualquier vecino puede ver en qué etapa va el aporte. No necesitas cuenta
        para auditar el recibo público
        {campaign.veedorName ? (
          <>
            {' '}
            · Veeduría de <strong>{campaign.veedorName}</strong>
          </>
        ) : null}
        .
      </p>

      <div className="farol-roles__stations" aria-label="Etapas de la caja segura">
        {campaign.milestones.map((milestone, index) => (
          <div key={milestone.id} className="farol-roles__station">
            <span
              className={`farol-roles__dot${milestone.completed ? ' is-done' : ''}`}
              aria-hidden
            />
            <span>
              Etapa {index + 1}:{' '}
              {index === 0
                ? 'Cotización (40%)'
                : 'Entrega con foto y factura (60%)'}
            </span>
            <span className="farol-roles__progress">{milestone.percent}%</span>
          </div>
        ))}
      </div>

      <p>
        Estado actual: <strong>{statusLabel(campaign.status)}</strong>. Recaudado{' '}
        <strong className="farol-roles__progress">{formatCop(campaign.raisedCop)}</strong>{' '}
        de {formatCop(campaign.goalCop)}.
      </p>

      <div className="farol-roles__actions">
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--primary"
          onClick={onDonate}
        >
          Aportar a {campaign.municipality}
        </button>
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--secondary"
          onClick={onShareQr}
        >
          Compartir QR con vecinos (WhatsApp)
        </button>
        <a
          className="farol-roles__btn farol-roles__btn--secondary"
          href={`#recibo-${campaign.id}`}
          style={{ display: 'inline-block', textAlign: 'center', textDecoration: 'none' }}
        >
          Comprobar recibo público ↗
        </a>
      </div>
    </div>
  )
}
