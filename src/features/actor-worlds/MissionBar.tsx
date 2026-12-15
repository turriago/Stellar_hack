import type { Role } from '../../shared/types/campaign'
import type { DemoMission } from './demoMission'
import { roleLabelEs } from './demoMission'
import '../../shared/styles/atlas.css'

export interface MissionBarProps {
  mission: DemoMission
  currentRole: Role
  onGoToSuggested: (role: Role) => void
}

export function MissionBar({
  mission,
  currentRole,
  onGoToSuggested,
}: MissionBarProps) {
  const needsSwitch = !mission.done && mission.suggestedRole !== currentRole

  return (
    <div className="atlas-mission" role="status">
      <span className="atlas-mission__ch">
        {mission.done
          ? 'Listo'
          : `${mission.chapter} — ${mission.chapterTitle.toLowerCase()}`}
      </span>
      <p className="atlas-mission__now">{mission.now}</p>
      {needsSwitch ? (
        <button
          type="button"
          className="atlas-mission__go"
          onClick={() => onGoToSuggested(mission.suggestedRole)}
        >
          Ir a {roleLabelEs(mission.suggestedRole)} →
        </button>
      ) : null}
    </div>
  )
}
