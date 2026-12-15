import { useMemo, useState } from 'react'
import type { Campaign, Role } from '../../shared/types/campaign'
import {
  approveDelivery,
  attachDeliveryEvidence,
  attachQuote,
  cloneCampaign,
  formatCop,
  reportInconsistency,
  statusLabel,
} from './campaignActions'
import { CiudadanoPanel } from './CiudadanoPanel'
import { FundacionPanel } from './FundacionPanel'
import { RoleSwitcher } from './RoleSwitcher'
import { VeedorPanel } from './VeedorPanel'
import './role-actions.css'

export interface RoleActionsPanelProps {
  /** Campaña inicial (se clona; no muta el mock compartido). */
  campaign: Campaign
  /** Rol inicial de la demo. */
  initialRole?: Role
  /** Notifica cambios locales de campaña al contenedor (mapa/panel). */
  onCampaignChange?: (campaign: Campaign) => void
  /** Notifica cambio de rol. */
  onRoleChange?: (role: Role) => void
  /** Ciudadano: abrir flujo de aporte. */
  onDonate?: () => void
  /** Ciudadano: abrir afiche QR / WhatsApp. */
  onShareQr?: () => void
}

type Toast = { kind: 'ok' | 'error'; message: string } | null

function completeGoalForDemo(campaign: Campaign): Campaign {
  const next = cloneCampaign(campaign)
  next.itemCurrent = next.itemTarget
  next.raisedCop = next.goalCop
  return next
}

export function RoleActionsPanel({
  campaign: seed,
  initialRole = 'ciudadano',
  onCampaignChange,
  onRoleChange,
  onDonate,
  onShareQr,
}: RoleActionsPanelProps) {
  const [role, setRole] = useState<Role>(initialRole)
  const [campaign, setCampaign] = useState(() => cloneCampaign(seed))
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<Toast>(null)

  const badgeClass = useMemo(() => {
    return `farol-roles__badge farol-roles__badge--${campaign.status}`
  }, [campaign.status])

  function publish(next: Campaign) {
    setCampaign(next)
    onCampaignChange?.(next)
  }

  function changeRole(next: Role) {
    setRole(next)
    onRoleChange?.(next)
    setToast(null)
  }

  async function run(
    action: () => Campaign | { campaign: Campaign; ok: boolean; reason?: string },
    okMsg: string,
  ) {
    setBusy(true)
    setToast(null)
    try {
      await new Promise((r) => setTimeout(r, 280))
      const result = action()
      if ('ok' in result) {
        if (!result.ok) {
          setToast({
            kind: 'error',
            message: result.reason ?? 'No se pudo completar la acción.',
          })
          return
        }
        publish(result.campaign)
        setToast({ kind: 'ok', message: okMsg })
        return
      }
      publish(result)
      setToast({ kind: 'ok', message: okMsg })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="farol-roles" aria-label="Acciones por rol">
      <h2 className="farol-roles__title">Vista de demo</h2>
      <p className="farol-roles__hint">
        Cambia de rol para recaudar confianza: ciudadano audita, fundación carga
        comprobantes y el veedor confirma la entrega
        {campaign.veedorName ? ` (${campaign.veedorName})` : ''}.
      </p>

      <RoleSwitcher value={role} onChange={changeRole} />

      <div className="farol-roles__meta">
        <span className={badgeClass}>{statusLabel(campaign.status)}</span>
        <span className="farol-roles__progress">
          {campaign.itemCurrent}/{campaign.itemTarget} {campaign.itemLabel} ·{' '}
          {formatCop(campaign.raisedCop)}
        </span>
      </div>

      {role === 'ciudadano' ? (
        <CiudadanoPanel
          campaign={campaign}
          onDonate={onDonate}
          onShareQr={onShareQr}
        />
      ) : null}

      {role === 'fundacion' ? (
        <>
          <FundacionPanel
            campaign={campaign}
            busy={busy}
            onAttachQuote={() =>
              run(
                () =>
                  attachQuote(
                    campaign,
                    `/mocks/evidence/${campaign.id}-cotizacion.html`,
                    'Cotización del proveedor',
                  ),
                'Cotización guardada. Anticipo de la etapa 1 listo en la caja segura.',
              )
            }
            onAttachPhoto={() =>
              run(
                () =>
                  attachDeliveryEvidence(
                    campaign,
                    'foto',
                    `/mocks/evidence/${campaign.id}-entrega.jpg`,
                    'Foto de entrega',
                  ),
                'Foto de entrega cargada (sin rostros de menores).',
              )
            }
            onAttachInvoice={() =>
              run(
                () =>
                  attachDeliveryEvidence(
                    campaign,
                    'factura',
                    `/mocks/evidence/${campaign.id}-factura.html`,
                    'Factura de compra',
                  ),
                'Factura de compra cargada.',
              )
            }
          />
          {campaign.status === 'recaudando' &&
          campaign.itemCurrent < campaign.itemTarget ? (
            <div className="farol-roles__actions" style={{ marginTop: '0.65rem' }}>
              <button
                type="button"
                className="farol-roles__btn farol-roles__btn--secondary"
                disabled={busy}
                onClick={() =>
                  run(
                    () => completeGoalForDemo(campaign),
                    'Meta completa (simulación de demo). Ya puedes subir la cotización.',
                  )
                }
              >
                Completar meta (solo demo)
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {role === 'veedor' ? (
        <VeedorPanel
          campaign={campaign}
          busy={busy}
          onApprove={() =>
            run(
              () => approveDelivery(campaign),
              'Entrega confirmada. Se libera el pago restante de la caja segura.',
            )
          }
          onReportInconsistency={() => {
            const result = reportInconsistency(campaign)
            setToast({ kind: 'error', message: result.message })
          }}
        />
      ) : null}

      {toast ? (
        <div
          className={`farol-roles__toast farol-roles__toast--${toast.kind}`}
          role="status"
        >
          {toast.message}
        </div>
      ) : null}
    </section>
  )
}
