import { describe, expect, it } from 'vitest'
import stopwords from '../../content/stopwords-en.json'
import { firstSentenceWith, frequentTerms, sentenceAround, splitParagraphs, stripMarkdown } from './terms'

const text = 'The chamber is loaded. Each data logger records the temperature. The logger is placed in the container. Loggers must be calibrated.'

describe('document terms', () => {
  it('counts frequent words without common words', () => {
    const terms = frequentTerms(text, stopwords, 3)
    expect(terms[0]).toEqual({ term: 'logger', count: 2 })
    expect(terms.some((t) => t.term === 'the')).toBe(false)
  })
  it('finds the sentence around a selection', () => {
    const i = text.indexOf('records')
    expect(sentenceAround(text, i, i + 7)).toBe('Each data logger records the temperature.')
  })
  it('finds the first sentence with a term, as a whole word', () => {
    expect(firstSentenceWith(text, 'placed')).toBe('The logger is placed in the container.')
    expect(firstSentenceWith(text, 'load')).toBe('')
  })
  it('strips markdown and splits paragraphs', () => {
    expect(stripMarkdown('# Title\n\nSome **bold** [link](http://x)')).toBe('Title\n\nSome bold link')
    expect(splitParagraphs('a\nb\n\n\nc')).toEqual(['a b', 'c'])
  })
})
