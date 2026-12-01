import { describe, expect, it } from 'vitest'
import type { Exercise } from '../../content/types'
import { answer, current, isFinished, score, startSession } from './session'

const ex = (id: string): Exercise => ({ id, type: 'fillBlank', prompt: '', explanationPt: 'x', sentence: '___', answer: 'a' })

describe('lesson session', () => {
  it('finishes after all exercises are right', () => {
    let s = startSession([ex('1'), ex('2')])
    s = answer(s, true)
    s = answer(s, true)
    expect(isFinished(s)).toBe(true)
    expect(score(s)).toBe(1)
  })

  it('brings a wrong exercise back once at the end', () => {
    let s = startSession([ex('1'), ex('2')])
    s = answer(s, false)
    s = answer(s, true)
    expect(isFinished(s)).toBe(false)
    expect(current(s)?.id).toBe('1')
    s = answer(s, false) // wrong again: not re-queued a second time
    expect(isFinished(s)).toBe(true)
    expect(score(s)).toBe(0.5)
  })
})
