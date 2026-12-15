import type { Role } from '../../shared/types/campaign'
import '../../shared/styles/atlas.css'

export interface RoleGateProps {
  onSelect: (role: Role) => void
  onStartStory?: () => void
}

const CHAPTERS: {
  role: Role
  num: string
  title: string
  copy: string
}[] = [
  {
    role: 'ciudadano',
    num: '01',
    title: 'Vecino',
    copy: 'Aporta en Galapa y sigue el recibo en la bitácora.',
  },
  {
    role: 'fundacion',
    num: '02',
    title: 'Fundación',
    copy: 'Cotización 40%, luego foto y factura de entrega.',
  },
  {
    role: 'veedor',
    num: '03',
    title: 'Doña Rosa',
    copy: 'Confirma en el barrio y libera el 60%.',
  },
]

export function RoleGate({ onSelect, onStartStory }: RoleGateProps) {
  return (
    <div className="atlas-gate">
      <div className="atlas-gate__field" aria-hidden>
        <div className="atlas-gate__beam" />
        <div className="atlas-gate__mark">
          <span />
        </div>
        <div className="atlas-gate__coords">
          <span>10.9° N</span>
          <span>Atlántico · CO</span>
          <span>74.8° W</span>
        </div>
      </div>

      <div className="atlas-gate__panel">
        <p className="atlas-kicker">Confianza para donar</p>
        <h1 className="atlas-gate__brand">Farol</h1>
        <p className="atlas-gate__lead">
          Una historia:{' '}
          <strong>60 juguetes para la novena</strong> en Galapa · Villa
          Olímpica. El mapa es el escenario; la caja segura, el hilo.
        </p>

        <button
          type="button"
          className="civic-btn civic-btn--block atlas-gate__start"
          onClick={() => (onStartStory ? onStartStory() : onSelect('ciudadano'))}
        >
          Empezar en el mapa
        </button>

        <ol className="atlas-chapters">
          {CHAPTERS.map((ch) => (
            <li key={ch.role}>
              <button type="button" onClick={() => onSelect(ch.role)}>
                <span className="atlas-chapters__num">{ch.num}</span>
                <span>
                  <p className="atlas-chapters__title">{ch.title}</p>
                  <p className="atlas-chapters__copy">{ch.copy}</p>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
