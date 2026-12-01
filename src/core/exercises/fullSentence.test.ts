import { describe, expect, it } from 'vitest'
import { fullSentence } from './fullSentence'

const base = { id: 'x', prompt: '', explanationPt: '' }

describe('fullSentence', () => {
  it('fills the gap and drops the hint', () => {
    expect(fullSentence({ ...base, type: 'fillBlank', sentence: 'I ___ a hotel. (book)', answer: 'booked' })).toBe('I booked a hotel.')
    expect(fullSentence({ ...base, type: 'prepositionSwap', sentence: 'We arrived ___ the station.', options: [], answer: 'at' })).toBe('We arrived at the station.')
  })
  it('uses the answer or audio text', () => {
    expect(fullSentence({ ...base, type: 'transform', source: 'I booked.', target: 'negative', answer: "I didn't book." })).toBe("I didn't book.")
    expect(fullSentence({ ...base, type: 'listenChoose', audioText: 'Gate B12.', options: [], answer: 'B12' })).toBe('Gate B12.')
  })
  it('returns null for a question without a sentence', () => {
    expect(fullSentence({ ...base, type: 'multipleChoice', options: [], answer: 'bought' })).toBeNull()
  })
})
