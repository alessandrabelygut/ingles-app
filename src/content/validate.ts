import type { Exercise, Level, Mission, Unit } from './types'

const LEVEL_IDS = ['A1', 'A2', 'B1', 'B2', 'C1']
const MAX_LESSON_MINUTES = 5

/** Returns a list of human-readable problems; empty means the content is valid. */
export function validateContent(levels: Level[], units: Unit[], missions: Mission[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  const unique = (id: string, where: string) => {
    if (ids.has(id)) errors.push(`Duplicate id "${id}" in ${where}`)
    ids.add(id)
  }

  for (const l of levels) {
    if (!LEVEL_IDS.includes(l.id)) errors.push(`Unknown level id ${l.id}`)
    if (l.next && !levels.some((o) => o.id === l.next)) errors.push(`Level ${l.id} points to missing next ${l.next}`)
    if (l.totalLessons <= 0 || l.masteredCardsTarget <= 0 || l.totalMissions <= 0)
      errors.push(`Level ${l.id} totals must be positive`)
  }

  for (const u of units) {
    unique(u.id, 'units')
    if (!LEVEL_IDS.includes(u.level)) errors.push(`Unit ${u.id} has unknown level ${u.level}`)
    for (const lesson of u.lessons) {
      unique(lesson.id, u.id)
      if (lesson.estMinutes > MAX_LESSON_MINUTES) errors.push(`Lesson ${lesson.id} exceeds ${MAX_LESSON_MINUTES} min`)
      if (lesson.exercises.length === 0) errors.push(`Lesson ${lesson.id} has no exercises`)
      for (const c of lesson.vocab) {
        unique(c.id, lesson.id)
        if (!c.sentence.trim()) errors.push(`Card ${c.id} needs a sentence`)
      }
      for (const e of lesson.exercises) {
        unique(e.id, lesson.id)
        errors.push(...validateExercise(e))
      }
    }
  }

  for (const m of missions) {
    unique(m.id, 'missions')
    if (m.selfCheck.length === 0) errors.push(`Mission ${m.id} needs a self-check list`)
    if (m.unitId && !units.some((u) => u.id === m.unitId)) errors.push(`Mission ${m.id} points to missing unit`)
  }
  return errors
}

function validateExercise(e: Exercise): string[] {
  const errs: string[] = []
  if (!e.explanationPt.trim()) errs.push(`Exercise ${e.id} needs explanationPt`)
  switch (e.type) {
    case 'multipleChoice':
    case 'listenChoose':
    case 'prepositionSwap':
      if (!e.options.includes(e.answer)) errs.push(`Exercise ${e.id}: answer not among options`)
      break
    case 'fillBlank':
      if (!e.sentence.includes('___')) errs.push(`Exercise ${e.id}: sentence needs "___"`)
      break
    case 'buildSentence': {
      const joined = e.blocks.join(' ')
      const sorted = (s: string) => s.split(/\s+/).sort().join(' ')
      if (sorted(joined) !== sorted(e.answer)) errs.push(`Exercise ${e.id}: blocks do not form the answer`)
      break
    }
    case 'transform':
      break
  }
  if (e.type === 'prepositionSwap' && !e.sentence.includes('___'))
    errs.push(`Exercise ${e.id}: sentence needs "___"`)
  return errs
}
