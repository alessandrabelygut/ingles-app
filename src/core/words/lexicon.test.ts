import { describe, expect, it } from 'vitest'
import { buildLexicon, lookup, verbForms } from './lexicon'

const lex = buildLexicon(
  { sensor: 'sensor', hotel: 'hotel', train: 'trem', delay: 'atraso' },
  [
    { v: 'arrive', pt: 'chegar' },
    { v: 'catch', pt: 'pegar', past: 'caught', pp: 'caught' },
    { v: 'go', pt: 'ir', past: 'went', pp: 'gone' },
    { v: 'stop', pt: 'parar' },
    { v: 'try', pt: 'tentar' },
    { v: 'be', pt: 'ser, estar', past: 'was / were', pp: 'been' },
    { v: 'have', pt: 'ter', past: 'had', pp: 'had' },
    { v: 'do', pt: 'fazer', past: 'did', pp: 'done' },
    { v: 'train', pt: 'treinar' },
  ],
)

describe('lookup', () => {
  it('finds a base word', () => {
    expect(lookup(lex, 'Hotel')).toMatchObject({ lemma: 'hotel', pt: 'hotel', form: 'base' })
  })
  it('undoes regular past and tells past from participle by the word before', () => {
    expect(lookup(lex, 'arrived')).toMatchObject({ lemma: 'arrive', form: 'past' })
    expect(lookup(lex, 'arrived', 'has')).toMatchObject({ lemma: 'arrive', form: 'pp' })
    expect(lookup(lex, 'arrived', "haven't")).toMatchObject({ lemma: 'arrive', form: 'pp' })
  })
  it('handles irregular forms', () => {
    expect(lookup(lex, 'went')).toMatchObject({ lemma: 'go', form: 'past' })
    expect(lookup(lex, 'gone')).toMatchObject({ lemma: 'go', form: 'pp' })
    expect(lookup(lex, 'caught', 'had')).toMatchObject({ lemma: 'catch', form: 'pp' })
    expect(lookup(lex, 'were')).toMatchObject({ lemma: 'be', form: 'past' })
  })
  it('handles -ing, doubled consonants and y → ied', () => {
    expect(lookup(lex, 'arriving')).toMatchObject({ lemma: 'arrive', form: 'ing' })
    expect(lookup(lex, 'stopped')).toMatchObject({ lemma: 'stop', form: 'past' })
    expect(lookup(lex, 'tried')).toMatchObject({ lemma: 'try', form: 'past' })
    expect(lookup(lex, 'tries')).toMatchObject({ lemma: 'try', form: 'third' })
  })
  it('tells plurals from verb -s', () => {
    expect(lookup(lex, 'sensors')).toMatchObject({ lemma: 'sensor', form: 'plural' })
    expect(lookup(lex, 'arrives')).toMatchObject({ lemma: 'arrive', form: 'third' })
  })
  it('merges noun and verb meanings', () => {
    expect(lookup(lex, 'train')?.pt).toBe('treinar; trem')
  })
  it('explains contractions and strips punctuation and possessives', () => {
    expect(lookup(lex, "didn't")).toMatchObject({ form: 'contraction', lemma: 'did not' })
    expect(lookup(lex, '“hotel’s,')).toMatchObject({ lemma: 'hotel' })
  })
  it('returns null for unknown words', () => {
    expect(lookup(lex, 'xyzzy')).toBeNull()
  })
})

describe('verbForms', () => {
  it('builds regular forms', () => {
    expect(verbForms({ v: 'arrive', pt: '' })).toMatchObject({ past: 'arrived', pp: 'arrived', ing: 'arriving', third: 'arrives', irregular: false })
    expect(verbForms({ v: 'stop', pt: '' })).toMatchObject({ past: 'stopped', ing: 'stopping' })
    expect(verbForms({ v: 'study', pt: '' })).toMatchObject({ past: 'studied', third: 'studies', ing: 'studying' })
    expect(verbForms({ v: 'watch', pt: '' })).toMatchObject({ third: 'watches' })
  })
  it('keeps irregular forms', () => {
    expect(verbForms({ v: 'catch', pt: '', past: 'caught', pp: 'caught' })).toMatchObject({ past: 'caught', third: 'catches', irregular: true })
  })
})

describe('spelling suggestions', () => {
  it('suggests the closest dictionary words for a misspelling', async () => {
    const { lexicon } = await import('../../content/lexicon')
    const { spellingSuggestions } = await import('./lexicon')
    expect(spellingSuggestions(lexicon, 'wheather')[0]).toBe('weather')
    expect(spellingSuggestions(lexicon, 'recieve')).toContain('receive')
    expect(spellingSuggestions(lexicon, 'weather')).toEqual([])
  })
})
