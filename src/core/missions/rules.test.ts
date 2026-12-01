import { describe, expect, it } from 'vitest'
import { canCompleteMission, usedTargets } from './rules'

describe('mission rules', () => {
  it('requires the full self-check list', () => {
    expect(canCompleteMission([true, false], true, '')).toBe(false)
    expect(canCompleteMission([true, true], true, '')).toBe(true)
  })
  it('requires an answer, audio or text', () => {
    expect(canCompleteMission([true], false, '   ')).toBe(false)
    expect(canCompleteMission([true], false, 'I booked it.')).toBe(true)
  })
  it('requires at least one checklist item', () => {
    expect(canCompleteMission([], true, 'x')).toBe(false)
  })
  it('finds target words in the text', () => {
    expect(usedTargets(['booked', 'Did you check...?', 'so'], 'I booked a room. Did you check my name?')).toEqual(['booked', 'Did you check...?'])
  })
})
