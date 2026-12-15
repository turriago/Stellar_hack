import type { Role } from '../../shared/types/campaign'

const ROLES: { id: Role; label: string }[] = [
  { id: 'ciudadano', label: 'Ciudadano' },
  { id: 'fundacion', label: 'Fundación' },
  { id: 'veedor', label: 'Veedor' },
]

interface RoleSwitcherProps {
  value: Role
  onChange: (role: Role) => void
}

export function RoleSwitcher({ value, onChange }: RoleSwitcherProps) {
  return (
    <div className="farol-roles__switch" role="group" aria-label="Vista de demo">
      {ROLES.map((role) => (
        <button
          key={role.id}
          type="button"
          aria-pressed={value === role.id}
          onClick={() => onChange(role.id)}
        >
          {role.label}
        </button>
      ))}
    </div>
  )
}
