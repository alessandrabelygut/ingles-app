import { describe, expect, it } from 'vitest'
import { buildLexicon, lookup } from './lexicon'
import { isNewWord, mergeIntoContent, newWordsFile, parseNewWordsFile, withLearnerWords } from './learnerWords'

const base = buildLexicon({ sensor: 'sensor', hotel: 'hotel' }, [{ v: 'arrive', pt: 'chegar' }])
const w = (lemma: string, translationPt: string, isVerb = false) => ({ term: lemma, lemma, translationPt, isVerb })

describe('learner word bank', () => {
  it('tells new words from words the dictionary knows in any form', () => {
    expect(isNewWord(base, w('sensors', ''))).toBe(false)
    expect(isNewWord(base, w('arrived', ''))).toBe(false)
    expect(isNewWord(base, w('gauge', ''))).toBe(true)
    expect(isNewWord(base, { ...w('carry on', ''), kind: 'expression' })).toBe(false)
  })

  it('recognises saved words, with their inflections, without changing the built-in lexicon', () => {
    const lex = withLearnerWords(base, [w('gauge', 'medidor'), w('calibrate', 'calibrar', true), w('pending', '')])
    expect(lookup(lex, 'gauges')).toMatchObject({ lemma: 'gauge', pt: 'medidor', form: 'plural' })
    expect(lookup(lex, 'calibrated', 'was')).toMatchObject({ lemma: 'calibrate', pt: 'calibrar', form: 'pp' })
    expect(lookup(lex, 'pending')).toBeNull()
    expect(lex.learner?.has('gauge')).toBe(true)
    expect(lookup(base, 'gauge')).toBeNull()
  })

  it('never overrides a built-in meaning', () => {
    const lex = withLearnerWords(base, [w('hotel', 'pousada')])
    expect(lex).toBe(base)
    expect(lookup(lex, 'hotel')?.pt).toBe('hotel')
  })

  it('exports a file in the dictionary format and reads it back', () => {
    const file = newWordsFile(base, [w('gauge', 'medidor'), w('calibrate', 'calibrar', true), w('hotel', 'hotel'), w('probe', '')], new Date(0))
    expect(file.dictionary).toEqual({ gauge: 'medidor' })
    expect(file.verbs).toEqual([{ v: 'calibrate', pt: 'calibrar' }])
    expect(file.words.map((x) => x.lemma)).toEqual(['calibrate', 'gauge', 'probe'])
    expect(parseNewWordsFile(JSON.parse(JSON.stringify(file)))).toHaveLength(3)
    expect(() => parseNewWordsFile({ app: 'ingles-app', version: 1, tables: {} })).toThrow(/lista de palavras/)
  })

  it('merges an exported list into dictionary.json and verbs.json, sorted', () => {
    const out = mergeIntoContent({ sensor: 'sensor', hotel: 'hotel' }, [{ v: 'arrive', pt: 'chegar' }], [w('gauge', 'medidor'), w('calibrate', 'calibrar', true), w('sensors', 'x'), w('probe', '')], base)
    expect(Object.keys(out.dictionary)).toEqual(['gauge', 'hotel', 'sensor'])
    expect(out.verbs.map((v) => v.v)).toEqual(['arrive', 'calibrate'])
    expect(out.added).toEqual(['gauge', 'calibrate'])
    expect(out.skipped).toEqual(['sensors', 'probe'])
  })
})
