import type { Campaign } from '../../shared/types/campaign'

interface FundacionPanelProps {
  campaign: Campaign
  busy?: boolean
  onAttachQuote: () => void
  onAttachPhoto: () => void
  onAttachInvoice: () => void
}

function EvidenceList({ campaign }: { campaign: Campaign }) {
  const items = campaign.milestones.flatMap((m) =>
    m.evidence.map((e) => ({ ...e, stage: m.label })),
  )

  if (items.length === 0) {
    return <p>Aún no hay comprobantes cargados.</p>
  }

  return (
    <ul className="farol-roles__list">
      {items.map((item) => (
        <li key={item.id}>
          <span>
            {item.label} · {item.stage}
          </span>
          <a href={item.url} target="_blank" rel="noreferrer">
            Ver
          </a>
        </li>
      ))}
    </ul>
  )
}

export function FundacionPanel({
  campaign,
  busy = false,
  onAttachQuote,
  onAttachPhoto,
  onAttachInvoice,
}: FundacionPanelProps) {
  const goalReached =
    campaign.raisedCop >= campaign.goalCop || campaign.itemCurrent >= campaign.itemTarget

  return (
    <div className="farol-roles__panel">
      <h3>Acciones de la fundación</h3>
      <p>
        Sube la cotización para liberar el anticipo (etapa 1). Después de la
        entrega, adjunta foto y factura. Protege la privacidad de menores: sin
        rostros identificables.
      </p>

      <EvidenceList campaign={campaign} />

      <div className="farol-roles__actions">
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--primary"
          disabled={busy || campaign.status === 'verificado' || !goalReached}
          onClick={onAttachQuote}
        >
          Subir cotización (liberar 40%)
        </button>
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--secondary"
          disabled={busy || campaign.status === 'recaudando'}
          onClick={onAttachPhoto}
        >
          Subir foto de entrega
        </button>
        <button
          type="button"
          className="farol-roles__btn farol-roles__btn--secondary"
          disabled={busy || campaign.status === 'recaudando'}
          onClick={onAttachInvoice}
        >
          Subir factura de compra
        </button>
      </div>

      {!goalReached && campaign.status === 'recaudando' ? (
        <p className="farol-roles__privacy">
          La meta aún no se completa ({campaign.itemCurrent}/{campaign.itemTarget}{' '}
          {campaign.itemLabel}). La cotización se habilita al llegar a la meta.
        </p>
      ) : (
        <p className="farol-roles__privacy">
          Ley 1581: evita rostros de niños en las fotos de evidencia.
        </p>
      )}
    </div>
  )
}
