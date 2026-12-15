import type { Campaign, Role } from '../../shared/types/campaign'
import { FarolLogo } from '../map/FarolLogo'
import './actor-worlds.css'

export interface RoleGateProps {
  campaigns?: Campaign[]
  onSelect: (role: Role) => void
}

const formatCop = (value: number): string =>
  `$${value.toLocaleString('es-CO')} COP`

export function RoleGate({ campaigns = [], onSelect }: RoleGateProps) {
  const hero = campaigns[0]
  const pendingCount = campaigns.filter((c) => c.status === 'resguardo').length
  const pct = hero
    ? Math.min(100, Math.round((hero.raisedCop / Math.max(1, hero.goalCop)) * 100))
    : 70

  const cards: {
    role: Role
    step: string
    kicker: string
    title: string
    copy: string
    cta: string
    statusHint: string
    className: string
  }[] = [
    {
      role: 'ciudadano',
      step: 'Acto 1',
      kicker: 'Vecino / Donante',
      title: 'Explorar mapa y aportar',
      copy: 'Mira dónde falta ayuda en el Atlántico, elige cuántos juguetes sumar y sigue cada peso en el recibo público.',
      cta: 'Abrir mapa ciudadano',
      statusHint: `${campaigns.length || 3} zonas activas`,
      className: 'farol-gate__card--ciudadano',
    },
    {
      role: 'fundacion',
      step: 'Acto 2',
      kicker: 'Fundación operadora',
      title: 'Cotizar y entregar por etapas',
      copy: 'Desbloquea el 40% con cotización sin adelantar dinero propio y sube foto y factura al entregar.',
      cta: 'Abrir mesa de operación',
      statusHint: 'Etapa 1 (40%) · Etapa 2 (60%)',
      className: 'farol-gate__card--fundacion',
    },
    {
      role: 'veedor',
      step: 'Acto 3',
      kicker: 'Veedor comunitario',
      title: 'Verificar en el barrio',
      copy: 'Compara lo prometido contra la factura y foto real. Libera el 60% final o retiene si hay fallas.',
      cta: 'Abrir acta de verificación',
      statusHint:
        pendingCount > 0
          ? `${pendingCount} entrega lista para revisar`
          : 'Sin entregas pendientes aún',
      className: 'farol-gate__card--veedor',
    },
  ]

  return (
    <div className="farol-gate">
      <div className="farol-gate__hero">
        <FarolLogo />
        <h1 className="farol-gate__brand">
          Cada peso en el mapa, liberado por etapas.
        </h1>
        <p className="farol-gate__lead">
          {hero ? (
            <>
              Caso en vivo: <strong>{hero.title}</strong> en{' '}
              {hero.municipality} ({hero.neighborhood}) —{' '}
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                {hero.itemCurrent}/{hero.itemTarget} {hero.itemLabel} ·{' '}
                {formatCop(hero.raisedCop)} ({pct}%)
              </span>
              . Elige desde qué rol quieres recorrer la historia:
            </>
          ) : (
            'Elige desde qué rol quieres recorrer esta jornada en el Atlántico:'
          )}
        </p>
      </div>

      <div className="farol-gate__cards" role="list">
        {cards.map((card) => (
          <button
            key={card.role}
            type="button"
            role="listitem"
            className={`farol-gate__card ${card.className}`}
            onClick={() => onSelect(card.role)}
          >
            <div className="farol-gate__card-top">
              <span className="farol-gate__card-step">{card.step}</span>
              <span className="farol-gate__card-kicker">{card.kicker}</span>
            </div>
            <h2 className="farol-gate__card-title">{card.title}</h2>
            <p className="farol-gate__card-copy">{card.copy}</p>
            <div className="farol-gate__card-foot">
              <span className="farol-gate__card-hint">{card.statusHint}</span>
              <span className="farol-gate__card-cta">{card.cta} →</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
