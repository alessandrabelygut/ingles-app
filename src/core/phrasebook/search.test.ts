import { describe, expect, it } from 'vitest'
import { GOOD_MATCH, glossPt, googleTranslateUrl, normalizePt, reverseIndex, searchPhrases, stemPt, type PhraseEntry } from './search'

const entries: PhraseEntry[] = [
  { id: 'just', pt: ['acabamos de chegar', 'acabei de chegar'], en: 'We have just arrived.', structure: '', explanationPt: '', tag: '' },
  { id: 'miss', pt: ['perdi o trem'], en: 'I missed my train.', structure: '', explanationPt: '', tag: '' },
  { id: 'bill', pt: ['a conta por favor'], en: 'Could I have the bill, please?', structure: '', explanationPt: '', tag: '' },
]

describe('phrasebook search', () => {
  it('normalizes accents and punctuation', () => {
    expect(normalizePt('Já chegou?!')).toBe('ja chegou')
  })
  it('stems verb endings', () => {
    expect(stemPt('chegamos')).toBe(stemPt('chegar'))
  })
  it('finds an exact sentence', () => {
    expect(searchPhrases(entries, 'Acabamos de chegar!')[0]).toMatchObject({ entry: { id: 'just' }, score: 1 })
  })
  it('finds a reworded sentence above the good-match bar', () => {
    const [best] = searchPhrases(entries, 'ela acabou de chegar')
    expect(best.entry.id).toBe('just')
    expect(best.score).toBeGreaterThanOrEqual(GOOD_MATCH)
  })
  it('returns nothing for unrelated text', () => {
    expect(searchPhrases(entries, 'xyz qwe')).toEqual([])
  })
})

describe('word-by-word gloss', () => {
  const index = reverseIndex([['arrive', 'chegar'], ['train', 'trem; treinar'], ['hotel', 'hotel']])
  it('maps conjugated verbs by stem', () => {
    const g = glossPt(index, 'Chegamos no hotel')
    expect(g[0]).toEqual({ pt: 'chegamos', en: ['arrive'] })
    expect(g[2].en).toEqual(['hotel'])
  })
  it('builds a Google Translate link', () => {
    expect(googleTranslateUrl('acabamos de chegar')).toContain('text=acabamos%20de%20chegar')
  })
})
