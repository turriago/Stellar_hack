import type { Role } from '../../shared/types/campaign'

export interface RoleGateProps {
  onSelect: (role: Role) => void
  onStartStory?: () => void
  onReset?: () => void
  networkLabel?: string
  networkLive?: boolean
}

const ACTORS: {
  role: Role
  title: string
  copy: string
  cta: string
}[] = [
  {
    role: 'ciudadano',
    title: 'Público',
    copy: 'Aporta juguetes a Galapa y sigue el recibo en la bitácora.',
    cta: 'Entrar como público',
  },
  {
    role: 'fundacion',
    title: 'Fundación',
    copy: 'Cotización, anticipo 40% y evidencia de entrega.',
    cta: 'Entrar como fundación',
  },
  {
    role: 'veedor',
    title: 'Veedor',
    copy: 'Revisa foto y factura; libera o retiene el 60%.',
    cta: 'Entrar como veedor',
  },
]

export function RoleGate({
  onSelect,
  onStartStory,
  onReset,
  networkLabel,
  networkLive,
}: RoleGateProps) {
  return (
    <div className="actor-body role-gate">
      <main className="actor-main role-gate__main">
        <section className="step-panel scene scene--ficha role-gate__scene">
          <div className="scene__col">
            <div className="scene__title">
              <p className="actor-kicker">Demo territorial · Atlántico</p>
              <h1>Farol</h1>
            </div>
            <p className="scene__lead scene__lead--trust">
              60 juguetes para la novena en Galapa · Villa Olímpica. Elige un
              actor y recorre el flujo de la caja segura.
            </p>
            {networkLabel ? (
              <p className="scene__lead" style={{ marginTop: -8 }}>
                <span
                  className={`farol-net-badge${networkLive ? ' farol-net-badge--live' : ''}`}
                >
                  {networkLive ? 'En red' : 'Demo'}
                </span>{' '}
                {networkLabel}
              </p>
            ) : null}
            <div className="actor-actions">
              <button
                type="button"
                className="btn btn--cayena btn--gate"
                onClick={() =>
                  onStartStory ? onStartStory() : onSelect('ciudadano')
                }
              >
                Empezar como público
                <span className="arrow" aria-hidden>
                  →
                </span>
              </button>
              {onReset ? (
                <button type="button" className="btn btn--ghost" onClick={onReset}>
                  Reiniciar demo
                </button>
              ) : null}
            </div>
          </div>

          <div className="scene__col scene__col--visual">
            <div className="dossier dossier--fill">
              <div className="dossier__head">
                <h2>Elige actor</h2>
                <p>Tres caminos, una misma campaña.</p>
              </div>
              <div className="dossier__body role-gate__list">
                {ACTORS.map((actor) => (
                  <article key={actor.role} className="role-gate__card">
                    <h3>{actor.title}</h3>
                    <p>{actor.copy}</p>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => onSelect(actor.role)}
                    >
                      {actor.cta}
                      <span className="arrow" aria-hidden>
                        →
                      </span>
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
