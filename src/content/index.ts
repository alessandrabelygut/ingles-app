import type { Level, LevelId, Mission, PlacementQuestion, Unit } from './types'
import levelsJson from './levels.json'
import placementJson from './placement-test.json'

const unitModules = import.meta.glob<Unit>('./units/*.json', { eager: true, import: 'default' })
const missionModules = import.meta.glob<Mission[]>('./missions/*.json', { eager: true, import: 'default' })

export const levels = levelsJson as Level[]
export const placementTest = placementJson as PlacementQuestion[]

export const units: Unit[] = Object.values(unitModules).sort((a, b) =>
  a.level === b.level ? a.order - b.order : a.level.localeCompare(b.level),
)

export const missions: Mission[] = Object.values(missionModules).flat()

export function getLevel(id: LevelId): Level {
  const level = levels.find((l) => l.id === id)
  if (!level) throw new Error(`Unknown level ${id}`)
  return level
}

export function unitsForLevel(id: LevelId): Unit[] {
  return units.filter((u) => u.level === id)
}

export function missionsForLevel(id: LevelId): Mission[] {
  return missions.filter((m) => m.level === id)
}

/** Number of correct placement answers → suggested level. */
export function levelFromPlacement(correct: number): LevelId {
  if (correct <= 2) return 'A1'
  if (correct <= 4) return 'A2'
  if (correct <= 6) return 'B1'
  return 'B2'
}
