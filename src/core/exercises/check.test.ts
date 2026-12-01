import { describe, expect, it } from 'vitest'
import type { Exercise } from '../../content/types'
import { checkAnswer, normalize, shuffle } from './check'

const transform: Exercise = {
  id: 't', type: 'transform', prompt: '', explanationPt: 'x', source: 'I booked a flight.', target: 'negative',
  answer: "I didn't book a flight to Berlin.",
}

describe('answer checking', () => {
  it('ignores case, spaces and final punctuation', () => {
    expect(checkAnswer(transform, "  i didn't   book a flight to berlin ")).toBe(true)
  })
  it('treats contractions and full forms as equal', () => {
    expect(checkAnswer(transform, 'I did not book a flight to Berlin.')).toBe(true)
    expect(normalize('We weren’t waiting')).toBe('we were not waiting')
    expect(normalize("I can't")).toBe('i cannot')
  })
  it('rejects a wrong verb form', () => {
    expect(checkAnswer(transform, "I didn't booked a flight to Berlin.")).toBe(false)
  })
  it('accepts listed alternatives', () => {
    const e: Exercise = { id: 'f', type: 'fillBlank', prompt: '', explanationPt: 'x', sentence: '___', answer: 'layover', accept: ['stopover'] }
    expect(checkAnswer(e, 'Stopover')).toBe(true)
  })
  it('rejects empty answers', () => {
    expect(checkAnswer(transform, '   ')).toBe(false)
  })
  it('shuffles deterministically and keeps all items', () => {
    const items = ['a', 'b', 'c', 'd', 'e']
    expect(shuffle(items, 's1')).toEqual(shuffle(items, 's1'))
    expect([...shuffle(items, 's1')].sort()).toEqual(items)
  })
})
