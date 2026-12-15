import type { Role } from '../../shared/types/campaign'
import { FarolLogo } from '../map/FarolLogo'
import './actor-worlds.css'

export interface RoleGateProps {
  onSelect: (role: Role) => void
}

const CARDS: {
  role: Role
  kicker: string
  title: string
  copy: string
  className: string
}[] = [
  {
    role: 'ciudadano',
    kicker: 'Donar y auditar',
    title: 'Ciudadano / vecino',
    copy: 'Explora el mapa, aporta en pesos y comprueba el recibo público. Una sola misión: confiar con prueba.',
    className: 'farol-gate__card--ciudadano',
  },
  {
    role: 'fundacion',
    kicker: 'Operar la campaña',
    title: 'Fundación',
    copy: 'Sube la cotización (etapa 1) y las evidencias de entrega (etapa 2). Sin mezclar con el donante.',
    className: 'farol-gate__card--fundacion',
  },
  {
    role: 'veedor',
    kicker: 'Vigilancia del barrio',
    title: 'Veedor comunitario',
    copy: 'Revisa foto y factura en el territorio. Confirma y libera el pago, o reporta inconsistencia.',
    className: 'farol-gate__card--veedor',
  },
]

export function RoleGate({ onSelect }: RoleGateProps) {
  return (
    <div className="farol-gate">
      <FarolLogo />
      <h1 className="farol-gate__brand">Farol</h1>
      <p className="farol-gate__lead">
        Confianza para donar en el Atlántico. Elige cómo quieres entrar: cada
        actor tiene su propio camino, sin mezclar botones.
      </p>

      <div className="farol-gate__cards" role="list">
        {CARDS.map((card) => (
          <button
            key={card.role}
            type="button"
            role="listitem"
            className={`farol-gate__card ${card.className}`}
            onClick={() => onSelect(card.role)}
          >
            <span className="farol-gate__card-kicker">{card.kicker}</span>
            <h2 className="farol-gate__card-title">{card.title}</h2>
            <p className="farol-gate__card-copy">{card.copy}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
