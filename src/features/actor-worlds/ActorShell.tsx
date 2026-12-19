import type { ReactNode } from 'react'
import type { Role } from '../../shared/types/campaign'

export interface ActorStep {
  id: number
  label: string
  tag: string
  mission: string
  disabled?: boolean
}

export interface ActorShellProps {
  role: Role
  roleLabel: string
  steps: ActorStep[]
  activeStep: number
  onStepChange: (step: number) => void
  onSelectRole: (role: Role) => void
  children: ReactNode
  /** Ej. "Caja en red de pruebas" / "Simulación estable" */
  networkLabel?: string
  networkLive?: boolean
}

const NAV: { role: Role; label: string }[] = [
  { role: 'ciudadano', label: 'Público' },
  { role: 'fundacion', label: 'Fundación' },
  { role: 'veedor', label: 'Veedor' },
]

export function ActorShell({
  role,
  roleLabel,
  steps,
  activeStep,
  onStepChange,
  onSelectRole,
  children,
  networkLabel,
  networkLive,
}: ActorShellProps) {
  return (
    <div className="actor-body" data-actor-flow data-actor={role}>
      <header className="actor-top">
        <div className="actor-top__bar">
          <div className="actor-top__brand">
            Farol<span className="slash">/</span>
            <span className="role">{roleLabel}</span>
            {networkLabel ? (
              <span
                className={`farol-net-badge${networkLive ? ' farol-net-badge--live' : ''}`}
                title={networkLabel}
              >
                {networkLive ? 'En red' : 'Demo'}
              </span>
            ) : null}
          </div>
          <nav className="actor-top__nav" aria-label="Actores">
            {NAV.map((item) => (
              <button
                key={item.role}
                type="button"
                className={item.role === role ? 'is-current' : undefined}
                onClick={() => onSelectRole(item.role)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="actor-steps" role="tablist" aria-label={`Pasos de ${roleLabel}`}>
          {steps.map((step) => {
            const pressed = step.id === activeStep
            return (
              <button
                key={step.id}
                type="button"
                data-step={step.id}
                data-mission={step.mission}
                aria-label={`${String(step.id).padStart(2, '0')} ${step.label}`}
                aria-pressed={pressed}
                disabled={step.disabled}
                aria-disabled={step.disabled || undefined}
                onClick={() => {
                  if (!step.disabled) onStepChange(step.id)
                }}
              >
                <span className="step-tag" aria-hidden="true">
                  {step.tag}
                </span>
                <span className="step-label">{step.label}</span>
                <span className="step-num" aria-hidden="true">
                  {String(step.id).padStart(2, '0')}
                </span>
              </button>
            )
          })}
        </div>
      </header>
      <main className="actor-main">{children}</main>
    </div>
  )
}
