import type { Campaign } from '../../shared/types/campaign'
import { canApprove } from './campaignActions'

interface VeedorPanelProps {
  campaign: Campaign
  busy?: boolean
  onApprove: () => void
  onReportInconsistency: () => void
}

export function VeedorPanel({
  campaign,
  busy = false,
  onApprove,
  onReportInconsistency,
}: VeedorPanelProps) {
  const ready = canApprove(campaign)
  const veedor = campaign.veedorName ?? 'Veedor comunitario'

  return (
    <div className="farol-roles__panel">
      <h3>Confirmación de {veedor}</h3>
      <p>
        El líder comunitario del barrio revisa la entrega en el territorio y
        confirma para liberar el resto de la caja segura (etapa 2). Las foto y
        factura quedan selladas (inalterables) en el recibo público.
      </p>

      <ul className="farol-roles__list">
        {(campaign.milestones[1]?.evidence ?? []).map((item) => (
          <li key={item.id}>
            <span>{item.label}</span>
            <a href={item.url} target="_blank" rel="noreferrer">
              Ver
            </a>
          </li>
        ))}
      </ul>

      {(campaign.milestones[1]?.evidence?.length ?? 0) === 0 ? (
        <p className="farol-roles__privacy">
          Aún no hay evidencias de entrega para revisar.
        </p>
      ) : null}

      <div className="farol-roles__actions">
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--confirm"
          disabled={busy || !ready}
          onClick={onApprove}
        >
          Confirmar entrega y liberar pago
        </button>
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--secondary"
          disabled={busy || campaign.status === 'verificado'}
          onClick={onReportInconsistency}
        >
          Reportar inconsistencia
        </button>
      </div>

      {!ready && campaign.status !== 'verificado' ? (
        <p className="farol-roles__privacy">
          Necesitas campaña en caja segura, más foto y factura de entrega.
        </p>
      ) : null}

      {campaign.status === 'verificado' ? (
        <p className="farol-roles__privacy">
          Entrega ya verificada. Gracias, {veedor}.
        </p>
      ) : null}
    </div>
  )
}
