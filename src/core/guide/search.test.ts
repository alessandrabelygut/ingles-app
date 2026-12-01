import { describe, expect, it } from 'vitest'
import glossary from '../../content/glossary.json'
import guide from '../../content/grammar-guide.json'
import { fold, search } from './search'

describe('guide search', () => {
  it('ignores accents and case', () => {
    expect(fold('Preposições')).toBe('preposicoes')
    expect(search(guide, 'PREPOSICOES', (g) => [g.title]).map((g) => g.id)).toEqual(['g-prepositions-place'])
  })
  it('matches portuguese or english in the glossary', () => {
    expect(search(glossary, 'desvio', (e) => [e.term, e.pt])[0].term).toBe('deviation')
    expect(search(glossary, 'boarding', (e) => [e.term, e.pt])[0].pt).toBe('cartão de embarque')
  })
  it('returns everything for an empty query', () => {
    expect(search(glossary, '  ', (e) => [e.term])).toHaveLength(glossary.length)
  })
})
