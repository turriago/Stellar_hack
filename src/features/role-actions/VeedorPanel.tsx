import type { Campaign } from '../../shared/types/campaign'
import { canApprove } from './campaignActions'

interface VeedorPanelProps {
  campaign: Campaign
  busy?: boolean
  onApprove: () => void
}

export function VeedorPanel({ campaign, busy = false, onApprove }: VeedorPanelProps) {
  const ready = canApprove(campaign)

  return (
    <div className="farol-roles__panel">
      <h3>Confirmación del veedor</h3>
      <p>
        El líder comunitario del barrio revisa la entrega en el territorio y
        confirma para liberar el resto de la caja segura (etapa 2).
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

      <div className="farol-roles__actions">
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--confirm"
          disabled={busy || !ready}
          onClick={onApprove}
        >
          Confirmar entrega (liberar 60%)
        </button>
      </div>

      {!ready && campaign.status !== 'verificado' ? (
        <p className="farol-roles__privacy">
          Necesitas campaña en caja segura, más foto y factura de entrega.
        </p>
      ) : null}

      {campaign.status === 'verificado' ? (
        <p className="farol-roles__privacy">Entrega ya verificada. Gracias, veedor.</p>
      ) : null}
    </div>
  )
}
