import { describe, expect, it } from 'vitest'
import { units } from '.'
import { lexicon } from './lexicon'
import { lookup } from '../core/words/lexicon'
import phrasebook from './phrasebook.json'
import dialogues from './dialogues.json'
import expressions from './expressions.json'
import glossary from './glossary.json'
import { translationOf } from './translate'
import { fullSentence } from '../core/exercises/fullSentence'

/** Every word of the course's English sentences must be found by the offline dictionary (names excepted). */
function unknownWords(texts: string[]): string[] {
  const miss = new Set<string>()
  for (const t of texts) {
    const toks = t.split(/\s+/)
    toks.forEach((tok, i) => {
      if (!/[a-z]/i.test(tok) || /\d/.test(tok)) return
      if (/^[A-Z]/.test(tok) && i > 0) return // proper nouns: Berlin, Munich…
      if (!lookup(lexicon, tok, toks[i - 1])) miss.add(tok)
    })
  }
  return [...miss]
}

describe('offline dictionary', () => {
  it('knows every word of the vocabulary sentences', () => {
    const texts = units.flatMap((u) => u.lessons.flatMap((l) => l.vocab.map((v) => v.sentence)))
    expect(unknownWords(texts)).toEqual([])
  })
  it('knows every word of the phrasebook answers', () => {
    expect(unknownWords(phrasebook.map((p) => p.en))).toEqual([])
  })
  it('knows every word of the original dialogues', () => {
    expect(unknownWords(dialogues.flatMap((d) => d.lines.map((l) => l.text)))).toEqual([])
  })
  it('knows every word of the expression bank examples', () => {
    expect(unknownWords(expressions.flatMap((x) => [x.en, ...x.examples.map((e) => e.en)]))).toEqual([])
  })
  it('has a Portuguese meaning for every verb', () => {
    for (const v of lexicon.verbs.values()) expect(v.pt.trim(), v.v).not.toBe('')
  })
})

describe('sentence translations', () => {
  it('translates every vocabulary sentence, exercise sentence and glossary example', () => {
    const texts = [
      ...units.flatMap((u) => u.lessons.flatMap((l) => l.vocab.map((v) => v.sentence))),
      ...units.flatMap((u) => u.lessons.flatMap((l) => l.exercises.map(fullSentence))).filter((s): s is string => !!s),
      ...glossary.map((g) => g.example),
    ]
    expect(texts.filter((t) => !translationOf(t))).toEqual([])
  })
})
