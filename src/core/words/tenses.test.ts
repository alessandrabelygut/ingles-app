import { describe, expect, it } from 'vitest'
import { gapExercises, tenseSentences, wordGapExercises } from './tenses'

describe('tenseSentences', () => {
  const s = tenseSentences({ v: 'arrive', pt: 'chegar', c: 'at the hotel' })
  const by = (t: string) => s.find((x) => x.tense === t)!.sentence
  it('builds one sentence per tense with the right form', () => {
    expect(by('Simple Present')).toBe('She usually arrives at the hotel.')
    expect(by('Simple Past')).toBe('They arrived at the hotel yesterday.')
    expect(by('Present Perfect')).toBe('She has just arrived at the hotel.')
    expect(by('Present Perfect (pergunta)')).toBe('Have you ever arrived at the hotel?')
    expect(by('Going to')).toBe('We are going to arrive at the hotel next week.')
  })
  it('uses irregular forms', () => {
    const t = tenseSentences({ v: 'catch', pt: 'pegar', past: 'caught', pp: 'caught', c: 'the train' })
    expect(t.find((x) => x.tense === 'Past Perfect')!.sentence).toBe('He had already caught the train when I arrived.')
  })
  it('handles "be" without continuous tenses', () => {
    const b = tenseSentences({ v: 'be', pt: 'ser', past: 'was / were', pp: 'been', c: 'at the office' })
    expect(b.some((x) => x.tense.includes('Continuous'))).toBe(false)
    expect(b.find((x) => x.tense === 'Simple Present')!.sentence).toBe('She is usually at the office.')
    expect(b.find((x) => x.tense === 'Simple Past')!.sentence).toBe('They were at the office yesterday.')
  })
  it('works without a complement', () => {
    expect(tenseSentences({ v: 'rain', pt: 'chover' }).find((x) => x.tense === 'Simple Past')!.sentence).toBe('They rained yesterday.')
  })
})

describe('gap exercises', () => {
  it('blanks the verb phrase', () => {
    const g = gapExercises({ v: 'arrive', pt: 'chegar', c: 'at the hotel' }).find((x) => x.tense === 'Present Perfect')!
    expect(g.gapped).toBe('She _____ at the hotel.')
    expect(g.answer).toBe('has just arrived')
  })
  it('blanks a word in its sentences', () => {
    const g = wordGapExercises('platform', ['The train leaves from platform 7.', 'No match here.'])
    expect(g).toHaveLength(1)
    expect(g[0].gapped).toBe('The train leaves from _____ 7.')
  })
})
