import { describe, expect, it } from 'vitest'
import { lexicon } from '../../content/lexicon'
import bank from '../../content/expressions.json'
import { expressionForSelection, expressionsAt, findExpressions, passageText, phrasalForms, tokenize, usageNotes, type ExpressionEntry } from './expressions'
import { tenseSentences } from './tenses'

const entries = bank as ExpressionEntry[]
const find = (text: string) => {
  const tokens = tokenize(lexicon, text)
  return { tokens, matches: findExpressions(lexicon, entries, tokens) }
}

describe('expression bank matching', () => {
  it('finds a phrasal verb in any form', () => {
    const { matches } = find('The study was carried out by an outside team.')
    expect(matches.map((m) => m.entry.id)).toContain('carry-out')
    const m = matches.find((x) => x.entry.id === 'carry-out')!
    expect([m.start, m.end]).toEqual([3, 4])
  })

  it('explains a selection with extra words ("carried out by")', () => {
    const { tokens, matches } = find('The test was carried out by the team.')
    const m = expressionForSelection(matches, 3, 5)!
    expect(m.entry.en).toBe('carry out')
    expect(passageText(tokens, 3, 5)).toBe('carried out by')
    const notes = usageNotes(tokens, m)
    expect(notes[0]).toContain('Voz passiva')
    expect(notes[0]).toContain('was carried out by')
  })

  it('accepts an object between verb and particle', () => {
    const { tokens, matches } = find("I'll pick you up at the station.")
    const m = matches.find((x) => x.entry.id === 'pick-up')!
    expect(passageText(tokens, m.start, m.end)).toBe('pick you up')
    expect(usageNotes(tokens, m).join(' ')).toContain('objeto')
  })

  it('prefers the longer expression and lists expressions at a word', () => {
    const { matches } = find('My phone ran out of battery.')
    expect(matches[0].entry.en).toBe('run out of')
    expect(expressionsAt(matches, 0)).toEqual([])
    expect(expressionsAt(matches, 2)[0].entry.en).toBe('run out of')
  })

  it('matches fixed expressions and collocations with inflected words', () => {
    expect(find('According to the protocol, we need three cycles.').matches.map((m) => m.entry.en)).toContain('according to')
    expect(find('The cold spots were near the door.').matches.map((m) => m.entry.en)).toContain('cold spot')
  })

  it('does not match across a sentence break', () => {
    expect(find('We picked it. Up there is the hotel.').matches.map((m) => m.entry.id)).not.toContain('pick-up')
  })

  it('finds every bank entry in its own examples', () => {
    for (const e of entries) {
      const hits = e.examples.filter((x) => find(x.en).matches.some((m) => m.entry.id === e.id))
      expect(hits.length, e.id).toBeGreaterThan(0)
    }
  })
})

describe('phrasal verb forms and tenses', () => {
  it('builds every form with the particle', () => {
    const carry = lexicon.verbs.get('carry')!
    expect(phrasalForms(carry, 'out')).toMatchObject({ past: 'carried out', ing: 'carrying out', third: 'carries out' })
  })
  it('puts the particle inside the tense sentences', () => {
    const s = tenseSentences(lexicon.verbs.get('carry')!, 'the mapping', 'out')
    expect(s.find((x) => x.tense === 'Simple Past')!.sentence).toBe('They carried out the mapping yesterday.')
    expect(s.find((x) => x.tense === 'Present Perfect')!.answer).toBe('has just carried out')
  })
})
