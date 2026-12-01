import { describe, expect, it } from 'vitest'
import { levelFromPlacement, levels, missions, placementTest, units } from './index'
import { validateContent } from './validate'

describe('content JSON', () => {
  it('is valid', () => {
    expect(validateContent(levels, units, missions)).toEqual([])
  })

  it('has the five levels in order', () => {
    expect(levels.map((l) => l.id)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1'])
  })

  it('starts the B1 path with the travel worksheet unit', () => {
    const b1 = units.filter((u) => u.level === 'B1')
    expect(b1[0].source).toBe('own-worksheet')
  })

  it('catches a broken exercise', () => {
    const broken = structuredClone(units[0])
    broken.id = 'x'
    broken.lessons = [{ ...broken.lessons[0], id: 'x-l', vocab: [], exercises: [
      { id: 'x-e', type: 'multipleChoice', prompt: 'p', options: ['a'], answer: 'b', explanationPt: 'e' },
    ] }]
    expect(validateContent(levels, [broken], [])).toContain('Exercise x-e: answer not among options')
  })
})

describe('placement test', () => {
  it('has 8 questions whose answers are among the options', () => {
    expect(placementTest).toHaveLength(8)
    for (const q of placementTest) expect(q.options).toContain(q.answer)
  })
  it('maps scores to levels', () => {
    expect([0, 3, 6, 8].map(levelFromPlacement)).toEqual(['A1', 'A2', 'B1', 'B2'])
  })
})
